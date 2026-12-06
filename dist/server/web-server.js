import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { join, dirname, extname, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { log } from "../shared/logger.js";
import { corsPreflightResponse, disallowedCorsResponse, isAllowedBrowserOrigin } from "./cors.js";
import { assertWebServerNetworkAuth, authorizeApiRequest } from "./web-api-auth.js";
import { getOrCreateAuthToken, isAuthorizedApiRequest } from "./auth-token.js";
import { WebAuth } from "./web-auth.js";
import { CONFIG } from "../config.js";
import { resolveNodeHttpIdleTimeoutMs } from "../shared/request-timeouts.js";
import { parseSince } from "../shared/since.js";
import { handleListTags, handleSetTagLabel, handleListMemories, handleAddMemory, handleDeleteMemory, handleListTrash, handleRestoreMemory, handleBulkDelete, handleUpdateMemory, handleSearch, handleStats, handlePinMemory, handleUnpinMemory, handleRunCleanup, handleRunDeduplication, handleDreamingStatus, handleRunDreaming, handleDetectMigration, handleRunMigration, handleGetModelProvider, handleSetModelProvider, handleDeletePrompt, handleBulkDeletePrompts, handleGetUserProfile, handleGetProfileChangelog, handleGetProfileSnapshot, handleRefreshProfile, handleAICleanup, handleApplyCleanup, handleUpdateProfileItem, handleListSkills, handleGetSkill, handleCreateSkill, handleUpdateSkill, handleDeleteSkill, handleSkillsCatalogIndex, handleSkillsCatalogFile, handleMarkdownStatus, handleMarkdownReindex, handleGetMemory, } from "./api-handlers.js";
const isBun = typeof globalThis.Bun !== "undefined";
const MIN_FAILED_TAKEOVERS = 3;
export function attachNodeDisconnectHandlers(req, res, onDisconnect) {
    let disconnected = false;
    const disconnectOnce = () => {
        if (disconnected || res.writableEnded)
            return;
        disconnected = true;
        onDisconnect();
    };
    req.on("aborted", disconnectOnce);
    req.on("close", () => {
        if (req.aborted || !req.complete)
            disconnectOnce();
    });
    req.socket.on("error", disconnectOnce);
    req.socket.on("close", disconnectOnce);
    res.on("close", disconnectOnce);
}
/**
 * Decide whether the Node IncomingMessage carries a body that must be
 * wrapped as a WHATWG ReadableStream.
 *
 * Attaching `Readable.toWeb(req)` for every non-GET/HEAD method leaves the
 * stream unread when clients send no body (common for Web UI POSTs). Then
 * `req.complete` stays false and keepAlive/headersTimeout (~10s) destroy the
 * socket while long-running handlers are still awaiting — see #542.
 */
export function nodeIncomingHasBody(req, method) {
    if (method === "GET" || method === "HEAD")
        return false;
    if (req.headers["transfer-encoding"])
        return true;
    const raw = req.headers["content-length"];
    if (raw == null)
        return false;
    const value = Array.isArray(raw) ? raw[0] : raw;
    const length = Number(value);
    return Number.isFinite(length) && length > 0;
}
function serveFetch(opts) {
    if (isBun) {
        const bunHandle = globalThis.Bun.serve({
            port: opts.port,
            hostname: opts.hostname,
            fetch: opts.fetch,
        });
        return { stop: () => bunHandle.stop() };
    }
    // Node path: wrap node:http around the fetch-style handler. The adapter
    // converts IncomingMessage → Web Request and Web Response → ServerResponse.
    // Bodies stream both directions via the WHATWG Streams ↔ Node Streams
    // helpers that ship with Node 18+.
    const server = createServer(async (req, res) => {
        let destroyed = false;
        const abortController = new AbortController();
        const cleanup = () => {
            if (destroyed)
                return;
            destroyed = true;
            abortController.abort();
            if (!res.writableEnded)
                res.destroy();
            if (!req.socket.destroyed)
                req.socket.destroy();
        };
        attachNodeDisconnectHandlers(req, res, cleanup);
        try {
            const url = `http://${opts.hostname}:${opts.port}${req.url ?? "/"}`;
            const method = req.method ?? "GET";
            const hasBody = nodeIncomingHasBody(req, method);
            const webReq = new Request(url, {
                method,
                headers: req.headers,
                body: hasBody ? Readable.toWeb(req) : undefined,
                signal: abortController.signal,
                ...(hasBody ? { duplex: "half" } : {}),
            });
            const webRes = await opts.fetch(webReq);
            if (destroyed)
                return;
            res.statusCode = webRes.status;
            webRes.headers.forEach((value, name) => res.setHeader(name, value));
            res.setHeader("Connection", "close");
            if (webRes.body) {
                const src = Readable.fromWeb(webRes.body);
                res.on("close", () => {
                    if (!src.destroyed)
                        src.destroy();
                });
                src.pipe(res);
            }
            else {
                res.end();
            }
        }
        catch (error) {
            if (!res.headersSent) {
                res.statusCode = 500;
                res.setHeader("Content-Type", "text/plain");
            }
            if (!res.writableEnded) {
                res.end(`Internal Server Error: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
    });
    // Surface EADDRINUSE synchronously so callers can detect the
    // already-running-instance case the same way they do under Bun.
    let listenError;
    server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
            listenError = err;
        }
    });
    // exclusive: false disables SO_EXCLUSIVEADDRUSE on Windows, allowing
    // rebind after a crashed predecessor left orphaned sockets behind.
    server.listen({ port: opts.port, host: opts.hostname, reuseAddr: true, exclusive: false });
    server.unref();
    server.timeout = resolveNodeHttpIdleTimeoutMs(CONFIG.userProfileCleanupTimeoutMs);
    server.keepAliveTimeout = 10000;
    server.headersTimeout = 11000;
    if (listenError) {
        throw listenError;
    }
    return {
        stop: () => {
            server.closeAllConnections();
            server.close();
        },
    };
}
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
/**
 * Port fallback policy for the takeover loop. A port that fails to bind AND
 * answers no HTTP is treated as orphaned Windows kernel residue; after
 * `minFailedTakeovers` consecutive failed takeovers the web server moves to
 * `currentPort + 1`, bounded by `maxFallbackPort`.
 */
export function nextFallbackPort(currentPort, _failedTakeovers, _maxFallbackPort, _minFailedTakeovers = MIN_FAILED_TAKEOVERS) {
    return currentPort;
}
export class WebServer {
    server = null;
    config;
    isOwner = false;
    startPromise = null;
    healthCheckInterval = null;
    onTakeoverCallback = null;
    onPortsExhaustedCallback = null;
    portsExhaustedNotified = false;
    takeoverFailures = 0;
    maxFallbackPort;
    constructor(config) {
        this.config = config;
        this.maxFallbackPort = config.port + 10;
    }
    setOnTakeoverCallback(callback) {
        this.onTakeoverCallback = callback;
    }
    setOnPortsExhaustedCallback(callback) {
        this.onPortsExhaustedCallback = callback;
    }
    async start() {
        if (this.startPromise) {
            return this.startPromise;
        }
        this.startPromise = this._start();
        return this.startPromise;
    }
    async _start() {
        if (!this.config.enabled) {
            return;
        }
        assertWebServerNetworkAuth(this.config.host, this.config.apiToken, this.config.auth?.isEnabled() ?? false);
        try {
            this.server = serveFetch({
                port: this.config.port,
                hostname: this.config.host,
                fetch: this.handleRequest.bind(this),
            });
            this.isOwner = true;
        }
        catch (error) {
            const errorMsg = String(error);
            if (errorMsg.includes("EADDRINUSE") ||
                errorMsg.includes("address already in use") ||
                /Failed to start server.*Is port \d+ in use/.test(errorMsg)) {
                this.isOwner = false;
                this.server = null;
                this.startHealthCheckLoop();
            }
            else {
                this.isOwner = false;
                this.server = null;
                log("Web server failed to start", { error: errorMsg });
                throw error;
            }
        }
    }
    startHealthCheckLoop() {
        if (this.healthCheckInterval) {
            return;
        }
        this.healthCheckInterval = setInterval(async () => {
            const isAvailable = await this.checkServerAvailable();
            if (!isAvailable) {
                this.stopHealthCheckLoop();
                await this.attemptTakeover();
            }
        }, 10_000);
        this.healthCheckInterval.unref?.();
    }
    stopHealthCheckLoop() {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
        }
    }
    async attemptTakeover() {
        // prevent thundering herd: multiple non-owners racing to bind port
        const jitterMs = 500 + Math.random() * 1000;
        await new Promise((resolve) => setTimeout(resolve, jitterMs));
        if (await this.checkServerAvailable()) {
            // The original owner recovered. Reset the failure counter so a stale
            // count can't advance the port on the next, unrelated failure.
            this.takeoverFailures = 0;
            this.startHealthCheckLoop();
            return;
        }
        // The configured port is stable infrastructure. A transient slow health
        // response must not make clients converge on different neighboring ports.
        this.takeoverFailures = 0;
        try {
            // Reset startPromise so _start() can run again
            this.startPromise = null;
            await this._start();
        }
        catch {
            this.startHealthCheckLoop();
            return;
        }
        if (this.isOwner) {
            this.takeoverFailures = 0;
            log("Web server takeover successful", { port: this.config.port });
            if (this.onTakeoverCallback) {
                try {
                    await this.onTakeoverCallback();
                }
                catch (error) {
                    log("Takeover callback error", { error: String(error) });
                }
            }
        }
    }
    notifyPortsExhausted() {
        if (this.portsExhaustedNotified)
            return;
        this.portsExhaustedNotified = true;
        log("Web server unavailable: every candidate port is held by a non-responsive process", {
            port: this.config.port,
            maxFallbackPort: this.maxFallbackPort,
        });
        try {
            this.onPortsExhaustedCallback?.();
        }
        catch (error) {
            log("Ports exhausted callback error", { error: String(error) });
        }
    }
    async stop() {
        this.stopHealthCheckLoop();
        if (!this.isOwner || !this.server) {
            return;
        }
        this.server.stop();
        this.server = null;
        this.isOwner = false;
    }
    isRunning() {
        return this.server !== null;
    }
    isServerOwner() {
        return this.isOwner;
    }
    getUrl() {
        return `http://${this.config.host}:${this.config.port}`;
    }
    async checkServerAvailable() {
        try {
            const headers = this.config.apiToken
                ? { Authorization: `Bearer ${this.config.apiToken}` }
                : undefined;
            // With an API token, probe authenticated /api/v2/stats?probe=1 (cheap) so we
            // prove ownership without walking shards or scanning logs. Health stays
            // unauthenticated and is only safe when no token is configured.
            const endpoint = this.config.apiToken ? "/api/v2/stats?probe=1" : "/api/v2/health";
            const response = await fetch(`${this.getUrl()}${endpoint}`, {
                method: "GET",
                headers,
                signal: AbortSignal.timeout(10_000),
            });
            if (!response.ok)
                return false;
            // Fallback spans 10 neighbor ports; any 2xx from an unrelated local
            // service must not be mistaken for an opencode-mem owner. Require the
            // response to carry our API envelope.
            const body = (await response.json());
            if (endpoint === "/api/v2/health") {
                return body.success === true && body.status === "ok";
            }
            return body.success === true;
        }
        catch {
            return false;
        }
    }
    // --- HTTP request handling ---
    async handleRequest(req) {
        const url = new URL(req.url);
        const path = url.pathname;
        const method = req.method;
        const origin = req.headers.get("Origin");
        const auth = this.config.auth;
        const corsOptions = { httpAuthEnabled: auth?.isEnabled() ?? false };
        if (!isAllowedBrowserOrigin(origin, corsOptions)) {
            return disallowedCorsResponse();
        }
        if (method === "OPTIONS") {
            return corsPreflightResponse(req, corsOptions);
        }
        if (auth?.isEnabled()) {
            const authCheck = auth.check(req, path);
            if (!authCheck.ok && authCheck.response)
                return authCheck.response;
        }
        if (path.startsWith("/api/") && path !== "/api/v2/health" && !isAuthorizedApiRequest(req)) {
            const configuredTokenFailure = this.config.apiToken
                ? authorizeApiRequest(req, this.config.apiToken)
                : null;
            if (!this.config.apiToken || configuredTokenFailure) {
                return (configuredTokenFailure ??
                    this.jsonResponse({ success: false, error: "Unauthorized" }, 401));
            }
        }
        try {
            if (path === "/api/v2/health" && method === "GET") {
                return this.jsonResponse({
                    success: true,
                    status: "ok",
                    authEnabled: auth?.isEnabled() ?? false,
                });
            }
            if (path === "/" || path === "/index.html") {
                return this.serveStaticFile("index.html", "text/html");
            }
            if (path === "/favicon.ico") {
                return this.serveStaticFile("favicon.ico", "image/x-icon");
            }
            // Vite production assets (hashed JS/CSS/fonts) and other static files.
            if (method === "GET" && !path.startsWith("/api/")) {
                const relative = path.replace(/^\/+/, "");
                if (relative && !relative.includes("..")) {
                    const staticResponse = this.serveStaticFile(relative, this.contentTypeFor(relative));
                    if (staticResponse.status !== 404) {
                        return staticResponse;
                    }
                }
            }
            if (path === "/api/v2/tags" && method === "GET") {
                const result = await handleListTags();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/tags" && method === "PUT") {
                const body = (await req.json());
                const result = await handleSetTagLabel(String(body?.containerTag || ""), String(body?.displayName || ""));
                return this.jsonResponse(result);
            }
            if ((path === "/api/v2/memories" || path === "/api/memories") && method === "GET") {
                const tags = url.searchParams.getAll("tag").filter(Boolean);
                const tag = tags.length === 0 ? undefined : tags.length === 1 ? tags[0] : tags;
                const page = parseInt(url.searchParams.get("page") || "1");
                const pageSize = parseInt(url.searchParams.get("pageSize") || "20");
                const includePrompts = url.searchParams.get("includePrompts") !== "false";
                const createdAfter = parseSince(url.searchParams.get("since"));
                const result = await handleListMemories(tag, page, pageSize, includePrompts, createdAfter);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/memories" && method === "POST") {
                const body = (await req.json());
                const result = await handleAddMemory(body);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/memories/trash" && method === "GET") {
                const limit = parseInt(url.searchParams.get("limit") || "200");
                const result = await handleListTrash(limit);
                return this.jsonResponse(result);
            }
            if (path.startsWith("/api/v2/memories/") && path.endsWith("/restore") && method === "POST") {
                const parts = path.split("/");
                const id = parts[4];
                if (!id || id === "trash") {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const result = await handleRestoreMemory(id);
                return this.jsonResponse(result);
            }
            if (path.startsWith("/api/v2/memories/") && method === "DELETE") {
                const parts = path.split("/");
                const id = parts[4];
                if (!id || id === "bulk-delete" || id === "trash") {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const cascade = url.searchParams.get("cascade") === "true";
                const result = await handleDeleteMemory(id, cascade);
                return this.jsonResponse(result);
            }
            if (path.startsWith("/api/v2/memories/") && method === "GET") {
                const id = path.split("/").pop();
                if (!id || id === "bulk-delete" || id === "trash") {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const result = await handleGetMemory(id);
                return this.jsonResponse(result);
            }
            if (path.startsWith("/api/v2/memories/") && method === "PUT") {
                const id = path.split("/").pop();
                if (!id) {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const body = (await req.json());
                const result = await handleUpdateMemory(id, body);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/memories/bulk-delete" && method === "POST") {
                const body = (await req.json());
                const cascade = body.cascade !== false;
                const result = await handleBulkDelete(body.ids || [], cascade);
                return this.jsonResponse(result);
            }
            if ((path === "/api/v2/search" || path === "/api/search") && method === "GET") {
                const query = url.searchParams.get("q");
                const tags = url.searchParams.getAll("tag").filter(Boolean);
                const tag = tags.length === 0 ? undefined : tags.length === 1 ? tags[0] : tags;
                const page = parseInt(url.searchParams.get("page") || "1");
                const pageSize = parseInt(url.searchParams.get("pageSize") || "20");
                if (!query) {
                    return this.jsonResponse({ success: false, error: "query parameter required" });
                }
                const createdAfter = parseSince(url.searchParams.get("since"));
                const result = await handleSearch(query, tag, page, pageSize, createdAfter);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/markdown/status" && method === "GET") {
                const result = await handleMarkdownStatus();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/markdown/reindex" && method === "POST") {
                const result = await handleMarkdownReindex();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/stats" && method === "GET") {
                const probe = url.searchParams.get("probe") === "1";
                const result = await handleStats({ probe });
                return this.jsonResponse(result);
            }
            if (path.match(/^\/api\/v2\/memories\/[^/]+\/pin$/) && method === "POST") {
                const id = path.split("/")[4];
                if (!id) {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const result = await handlePinMemory(id);
                return this.jsonResponse(result);
            }
            if (path.match(/^\/api\/v2\/memories\/[^/]+\/unpin$/) && method === "POST") {
                const id = path.split("/")[4];
                if (!id) {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const result = await handleUnpinMemory(id);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/cleanup" && method === "POST") {
                const result = await handleRunCleanup();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/deduplicate" && method === "POST") {
                const result = await handleRunDeduplication();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/dreaming/status" && method === "GET") {
                const result = await handleDreamingStatus();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/dreaming/run" && method === "POST") {
                const result = await handleRunDreaming();
                if (!result.success && result.error === "already_running") {
                    return this.jsonResponse(result, 409);
                }
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/migration/detect" && method === "GET") {
                const result = await handleDetectMigration();
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/config/model-provider" && method === "GET") {
                const result = await handleGetModelProvider(this.config.loadProviderDirectory);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/config/model-provider" && method === "PUT") {
                const body = (await req.json());
                const result = await handleSetModelProvider(body, this.config.projectDirectory, this.config.reloadConfig);
                return this.jsonResponse(result, result.success ? 200 : 400);
            }
            if (path === "/api/v2/migration/run" && method === "POST") {
                const body = (await req.json());
                const strategy = body.strategy || "fresh-start";
                if (strategy !== "fresh-start" && strategy !== "re-embed") {
                    return this.jsonResponse({ success: false, error: "Invalid strategy" });
                }
                const result = await handleRunMigration(strategy, {
                    force: body.force === true,
                });
                return this.jsonResponse(result);
            }
            if (path.startsWith("/api/v2/prompts/") && method === "DELETE") {
                const parts = path.split("/");
                const id = parts[4];
                if (!id || id === "bulk-delete") {
                    return this.jsonResponse({ success: false, error: "Invalid ID" });
                }
                const cascade = url.searchParams.get("cascade") === "true";
                const result = await handleDeletePrompt(id, cascade);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/prompts/bulk-delete" && method === "POST") {
                const body = (await req.json());
                const cascade = body.cascade !== false;
                const result = await handleBulkDeletePrompts(body.ids || [], cascade);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile" && method === "GET") {
                const userId = url.searchParams.get("userId") || undefined;
                const result = await handleGetUserProfile(userId);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/changelog" && method === "GET") {
                const profileId = url.searchParams.get("profileId");
                const limit = parseInt(url.searchParams.get("limit") || "5");
                if (!profileId) {
                    return this.jsonResponse({ success: false, error: "profileId parameter required" });
                }
                const result = await handleGetProfileChangelog(profileId, limit);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/snapshot" && method === "GET") {
                const changelogId = url.searchParams.get("chlogId");
                if (!changelogId) {
                    return this.jsonResponse({ success: false, error: "changelogId parameter required" });
                }
                const result = await handleGetProfileSnapshot(changelogId);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/refresh" && method === "POST") {
                const body = (await req.json().catch(() => ({})));
                const userId = body.userId || undefined;
                const result = await handleRefreshProfile(userId);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/ai-cleanup" && method === "POST") {
                const body = (await req.json().catch(() => ({})));
                const userId = body.userId || undefined;
                const includeIds = Array.isArray(body.includeIds)
                    ? body.includeIds
                    : undefined;
                const profileVersion = typeof body.profileVersion === "number" ? body.profileVersion : undefined;
                const result = await handleAICleanup(userId, includeIds, profileVersion);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/ai-cleanup/apply" && method === "POST") {
                const body = (await req.json().catch(() => ({})));
                const userId = body.userId || undefined;
                const result = await handleApplyCleanup(userId, body);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/user-profile/item" && method === "PATCH") {
                const body = (await req.json().catch(() => ({})));
                const result = await handleUpdateProfileItem(body);
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/skills" && method === "GET") {
                const containerTag = url.searchParams.get("tag") || undefined;
                const enabledOnly = url.searchParams.get("enabledOnly") === "true";
                const result = await handleListSkills({ containerTag, enabledOnly });
                return this.jsonResponse(result);
            }
            if (path === "/api/v2/skills" && method === "POST") {
                const body = (await req.json().catch(() => ({})));
                const result = await handleCreateSkill(body);
                return this.jsonResponse(result, result.success ? 200 : 400);
            }
            if (path.startsWith("/api/v2/skills/") && method === "GET") {
                const id = decodeURIComponent(path.slice("/api/v2/skills/".length));
                if (!id || id.includes("/")) {
                    return this.jsonResponse({ success: false, error: "Invalid skill id" }, 400);
                }
                const result = await handleGetSkill(id);
                return this.jsonResponse(result, result.success ? 200 : 404);
            }
            if (path.startsWith("/api/v2/skills/") && method === "PUT") {
                const id = decodeURIComponent(path.slice("/api/v2/skills/".length));
                if (!id || id.includes("/")) {
                    return this.jsonResponse({ success: false, error: "Invalid skill id" }, 400);
                }
                const body = (await req.json().catch(() => ({})));
                const result = await handleUpdateSkill(id, body);
                return this.jsonResponse(result, result.success ? 200 : 400);
            }
            if (path.startsWith("/api/v2/skills/") && method === "DELETE") {
                const id = decodeURIComponent(path.slice("/api/v2/skills/".length));
                if (!id || id.includes("/")) {
                    return this.jsonResponse({ success: false, error: "Invalid skill id" }, 400);
                }
                const result = await handleDeleteSkill(id);
                return this.jsonResponse(result, result.success ? 200 : 404);
            }
            // OpenCode HTTP skill catalog (public path; prefer loopback / network auth).
            if (path === "/skills/index.json" && method === "GET") {
                const result = await handleSkillsCatalogIndex();
                if (!result.success || !result.data) {
                    return this.jsonResponse(result, 500);
                }
                return new Response(JSON.stringify(result.data), {
                    status: 200,
                    headers: { "Content-Type": "application/json; charset=utf-8" },
                });
            }
            // OpenCode catalog layout: /skills/{id}/{id}.md
            if (path.startsWith("/skills/") && path.endsWith(".md") && method === "GET") {
                const rest = path.slice("/skills/".length);
                const parts = rest.split("/").filter(Boolean);
                if (parts.length !== 2) {
                    return new Response("Not Found", { status: 404 });
                }
                const id = decodeURIComponent(parts[0]);
                const filename = decodeURIComponent(parts[1]);
                if (!id || filename !== `${id}.md`) {
                    return new Response("Not Found", { status: 404 });
                }
                const result = await handleSkillsCatalogFile(id);
                if (!result.success || !result.data?.markdown) {
                    return new Response("Not Found", { status: 404 });
                }
                return new Response(result.data.markdown, {
                    status: 200,
                    headers: { "Content-Type": "text/markdown; charset=utf-8" },
                });
            }
            // SPA fallback for client routes (e.g. /profile) — serve the app shell.
            if (method === "GET" && !path.startsWith("/api/") && !extname(path)) {
                return this.serveStaticFile("index.html", "text/html");
            }
            return new Response("Not Found", { status: 404 });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            return this.jsonResponse({
                success: false,
                error: message,
            }, message.startsWith("Invalid since value:") ? 400 : 500);
        }
    }
    contentTypeFor(filename) {
        switch (extname(filename).toLowerCase()) {
            case ".html":
                return "text/html";
            case ".js":
            case ".mjs":
                return "application/javascript";
            case ".css":
                return "text/css";
            case ".ico":
                return "image/x-icon";
            case ".svg":
                return "image/svg+xml";
            case ".png":
                return "image/png";
            case ".jpg":
            case ".jpeg":
                return "image/jpeg";
            case ".woff":
                return "font/woff";
            case ".woff2":
                return "font/woff2";
            case ".ttf":
                return "font/ttf";
            case ".json":
                return "application/json";
            case ".map":
                return "application/json";
            default:
                return "application/octet-stream";
        }
    }
    serveStaticFile(filename, contentType) {
        try {
            const webDir = [
                join(__dirname, "..", "web"),
                join(__dirname, "..", "..", "dist", "web"),
            ].find((candidate) => existsSync(candidate));
            if (!webDir) {
                return new Response("File not found", { status: 404 });
            }
            const filePath = normalize(join(webDir, filename));
            const normalizedWebDir = normalize(webDir);
            if (filePath !== normalizedWebDir && !filePath.startsWith(`${normalizedWebDir}${sep}`)) {
                return new Response("File not found", { status: 404 });
            }
            if (!existsSync(filePath)) {
                return new Response("File not found", { status: 404 });
            }
            const cacheControl = filename.startsWith("assets/") || contentType.startsWith("font/")
                ? "public, max-age=31536000, immutable"
                : contentType.startsWith("image/")
                    ? "public, max-age=86400"
                    : "no-cache";
            if (contentType.startsWith("image/") ||
                contentType.startsWith("font/") ||
                contentType === "application/octet-stream") {
                const content = readFileSync(filePath);
                return new Response(content, {
                    headers: {
                        "Content-Type": contentType,
                        "Cache-Control": cacheControl,
                    },
                });
            }
            let content = readFileSync(filePath, "utf-8");
            if (filename === "index.html" || filename.endsWith("/index.html")) {
                const token = getOrCreateAuthToken();
                content = content.replace("</head>", `<script>window.__OPENCODE_MEM_TOKEN__=${JSON.stringify(token)};</script></head>`);
            }
            return new Response(content, {
                headers: {
                    "Content-Type": contentType,
                    "Cache-Control": cacheControl,
                },
            });
        }
        catch {
            return new Response("File not found", { status: 404 });
        }
    }
    jsonResponse(data, status = 200) {
        return new Response(JSON.stringify(data), {
            status,
            headers: {
                "Content-Type": "application/json",
            },
        });
    }
}
const PROCESS_WEB_SERVER_KEY = Symbol.for("opencode-mem.web-server.state");
export class WebServerLease {
    state;
    stopped = false;
    onTakeoverCallback = null;
    onPortsExhaustedCallback = null;
    constructor(state) {
        this.state = state;
    }
    setOnTakeoverCallback(callback) {
        this.onTakeoverCallback = callback;
        if (this.state.coordinator === this)
            this.state.server.setOnTakeoverCallback(callback);
    }
    setOnPortsExhaustedCallback(callback) {
        this.onPortsExhaustedCallback = callback;
        if (this.state.coordinator === this)
            this.state.server.setOnPortsExhaustedCallback(callback);
    }
    isRunning() {
        return this.state.server.isRunning();
    }
    isServerOwner() {
        return this.state.coordinator === this && this.state.server.isServerOwner();
    }
    getUrl() {
        return this.state.server.getUrl();
    }
    async stop() {
        if (this.stopped)
            return;
        this.stopped = true;
        this.state.references -= 1;
        this.state.leases.delete(this);
        if (this.state.coordinator === this) {
            this.state.coordinator = this.state.leases.values().next().value ?? null;
            this.state.server.setOnTakeoverCallback(this.state.coordinator?.onTakeoverCallback ?? null);
            this.state.server.setOnPortsExhaustedCallback(this.state.coordinator?.onPortsExhaustedCallback ?? null);
        }
        if (this.state.references !== 0)
            return;
        const processState = globalThis;
        if (processState[PROCESS_WEB_SERVER_KEY] === this.state) {
            delete processState[PROCESS_WEB_SERVER_KEY];
        }
        await this.state.server.stop();
    }
}
export async function startWebServer(config) {
    const processState = globalThis;
    let state = processState[PROCESS_WEB_SERVER_KEY];
    if (!state) {
        const server = new WebServer(config);
        state = {
            server,
            startPromise: server.start(),
            references: 0,
            coordinator: null,
            leases: new Set(),
        };
        processState[PROCESS_WEB_SERVER_KEY] = state;
    }
    state.references += 1;
    try {
        await state.startPromise;
    }
    catch (error) {
        state.references -= 1;
        if (state.references === 0 && processState[PROCESS_WEB_SERVER_KEY] === state) {
            delete processState[PROCESS_WEB_SERVER_KEY];
        }
        throw error;
    }
    const lease = new WebServerLease(state);
    state.leases.add(lease);
    if (!state.coordinator)
        state.coordinator = lease;
    return lease;
}
