import { type IncomingMessage } from "node:http";
import { WebAuth } from "./web-auth.js";
import { type ProviderDirectoryEntry } from "./api-handlers.js";
type NodeEventSource = {
    on(event: string, listener: (...args: any[]) => void): unknown;
};
export declare function attachNodeDisconnectHandlers(req: NodeEventSource & {
    aborted: boolean;
    complete: boolean;
    socket: NodeEventSource;
}, res: NodeEventSource & {
    writableEnded: boolean;
}, onDisconnect: () => void): void;
/**
 * Decide whether the Node IncomingMessage carries a body that must be
 * wrapped as a WHATWG ReadableStream.
 *
 * Attaching `Readable.toWeb(req)` for every non-GET/HEAD method leaves the
 * stream unread when clients send no body (common for Web UI POSTs). Then
 * `req.complete` stays false and keepAlive/headersTimeout (~10s) destroy the
 * socket while long-running handlers are still awaiting — see #542.
 */
export declare function nodeIncomingHasBody(req: {
    headers: IncomingMessage["headers"];
}, method: string): boolean;
/**
 * Port fallback policy for the takeover loop. A port that fails to bind AND
 * answers no HTTP is treated as orphaned Windows kernel residue; after
 * `minFailedTakeovers` consecutive failed takeovers the web server moves to
 * `currentPort + 1`, bounded by `maxFallbackPort`.
 */
export declare function nextFallbackPort(currentPort: number, _failedTakeovers: number, _maxFallbackPort: number, _minFailedTakeovers?: number): number;
interface WebServerConfig {
    port: number;
    host: string;
    enabled: boolean;
    auth?: WebAuth;
    apiToken?: string;
    /** Project root used for project-scoped config writes and reloads. */
    projectDirectory?: string;
    /** Fresh provider directory straight from the host (snapshot may be empty). */
    loadProviderDirectory?: () => Promise<ProviderDirectoryEntry[]>;
    /** Reloads the running config after a config file write. */
    reloadConfig?: () => void;
}
export declare class WebServer {
    private server;
    private config;
    private isOwner;
    private startPromise;
    private healthCheckInterval;
    private onTakeoverCallback;
    private onPortsExhaustedCallback;
    private portsExhaustedNotified;
    private takeoverFailures;
    private readonly maxFallbackPort;
    constructor(config: WebServerConfig);
    setOnTakeoverCallback(callback: (() => Promise<void>) | null): void;
    setOnPortsExhaustedCallback(callback: (() => void) | null): void;
    start(): Promise<void>;
    private _start;
    private startHealthCheckLoop;
    private stopHealthCheckLoop;
    private attemptTakeover;
    private notifyPortsExhausted;
    stop(): Promise<void>;
    isRunning(): boolean;
    isServerOwner(): boolean;
    getUrl(): string;
    checkServerAvailable(): Promise<boolean>;
    private handleRequest;
    private contentTypeFor;
    private serveStaticFile;
    private jsonResponse;
}
type ProcessWebServerState = {
    server: WebServer;
    startPromise: Promise<void>;
    references: number;
    coordinator: WebServerLease | null;
    leases: Set<WebServerLease>;
};
export declare class WebServerLease {
    private readonly state;
    private stopped;
    private onTakeoverCallback;
    private onPortsExhaustedCallback;
    constructor(state: ProcessWebServerState);
    setOnTakeoverCallback(callback: (() => Promise<void>) | null): void;
    setOnPortsExhaustedCallback(callback: (() => void) | null): void;
    isRunning(): boolean;
    isServerOwner(): boolean;
    getUrl(): string;
    stop(): Promise<void>;
}
export declare function startWebServer(config: WebServerConfig): Promise<WebServerLease>;
export {};
//# sourceMappingURL=web-server.d.ts.map