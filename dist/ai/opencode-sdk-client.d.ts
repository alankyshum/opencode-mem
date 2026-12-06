import type { MemOpencodeClient } from "../host/mem-host.js";
export type HostTransport = {
    readonly fetch?: typeof fetch;
    readonly headers?: RequestInit["headers"];
};
/**
 * HTTP session client for OpenCode v2 server APIs (no @opencode-ai/sdk).
 */
export declare function createLazyV2Client(baseUrl: string, transport?: HostTransport): MemOpencodeClient;
//# sourceMappingURL=opencode-sdk-client.d.ts.map