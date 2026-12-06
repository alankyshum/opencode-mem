function stripTrailingSlash(url) {
    return url.endsWith("/") ? url.slice(0, -1) : url;
}
function buildQuery(directory) {
    if (!directory)
        return "";
    return `?directory=${encodeURIComponent(directory)}`;
}
function mergeHeaders(transport, extra) {
    const merged = new Headers(extra);
    if (transport?.headers) {
        const fromTransport = transport.headers instanceof Headers
            ? transport.headers
            : new Headers(transport.headers);
        fromTransport.forEach((value, key) => merged.set(key, value));
    }
    return merged;
}
async function requestJson(base, transport, method, path, body) {
    const fetchFn = transport?.fetch ?? globalThis.fetch;
    const url = `${base}${path}`;
    const init = {
        method,
        headers: mergeHeaders(transport, { "Content-Type": "application/json" }),
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    };
    const request = new Request(url, init);
    const response = await fetchFn(request);
    const contentType = response.headers.get("content-type") ?? "";
    let data;
    if (contentType.includes("application/json")) {
        data = await response.json();
    }
    else if (response.status !== 204) {
        const text = await response.text();
        data = text.length ? text : true;
    }
    else {
        data = true;
    }
    return { data, request, response };
}
/**
 * HTTP session client for OpenCode v2 server APIs (no @opencode-ai/sdk).
 */
export function createLazyV2Client(baseUrl, transport) {
    const base = stripTrailingSlash(baseUrl);
    return {
        session: {
            create: async (parameters) => {
                const directory = typeof parameters?.directory === "string" ? parameters.directory : undefined;
                const { data, request, response } = await requestJson(base, transport, "POST", `/session${buildQuery(directory)}`, parameters);
                return { data, request, response };
            },
            prompt: async (parameters) => {
                const sessionID = typeof parameters.sessionID === "string"
                    ? parameters.sessionID
                    : typeof parameters.path?.id === "string"
                        ? parameters.path.id
                        : undefined;
                if (!sessionID) {
                    throw new Error("opencode-mem: session id required for prompt");
                }
                const directory = typeof parameters.directory === "string" ? parameters.directory : undefined;
                const { path: _path, sessionID: _sessionID, directory: _directory, ...body } = parameters;
                const { data, request, response } = await requestJson(base, transport, "POST", `/session/${encodeURIComponent(sessionID)}/message${buildQuery(directory)}`, body);
                return { data, request, response };
            },
            delete: async (parameters) => {
                const sessionID = typeof parameters.sessionID === "string"
                    ? parameters.sessionID
                    : typeof parameters.path?.id === "string"
                        ? parameters.path.id
                        : undefined;
                if (!sessionID) {
                    throw new Error("opencode-mem: session id required for delete");
                }
                const directory = typeof parameters.directory === "string" ? parameters.directory : undefined;
                const { data, request, response } = await requestJson(base, transport, "DELETE", `/session/${encodeURIComponent(sessionID)}${buildQuery(directory)}`);
                return { data, request, response };
            },
            abort: async (parameters) => {
                const sessionID = typeof parameters.sessionID === "string"
                    ? parameters.sessionID
                    : typeof parameters.path?.id === "string"
                        ? parameters.path.id
                        : undefined;
                if (!sessionID) {
                    throw new Error("opencode-mem: session id required for abort");
                }
                const directory = typeof parameters.directory === "string" ? parameters.directory : undefined;
                const { data, request, response } = await requestJson(base, transport, "POST", `/session/${encodeURIComponent(sessionID)}/abort${buildQuery(directory)}`, {});
                return { data, request, response };
            },
        },
    };
}
