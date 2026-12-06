import type { Context } from "@opencode/plugin/promise/plugin";
import type { MemToastPayload } from "./toast-rpc.js";
export type ToastEmitter = {
    events: {
        emit: (name: "toast", data: MemToastPayload) => Promise<void>;
    };
};
/**
 * Adapts the released OpenCode v2 plugin context to the mem-host client shape
 * used by the shared opencode-mem implementation.
 */
export declare function createMemHostClient(ctx: Context, toastRpc?: ToastEmitter): any;
/** Normalize tool execute results into OpenCode Tool.Result shape. */
export declare function toToolResult(value: unknown): {
    content: string;
    metadata?: unknown;
};
/** Normalize host event envelopes (sync wrapper, version suffix, data→properties). */
export declare function normalizeHostEvent(raw: any): {
    type: string;
    properties: any;
};
export declare function isSessionExecutionTerminal(type: string): boolean;
export declare function eventBelongsToLocation(ctx: Context, raw: any, ownsPendingSession?: (sessionID: string) => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=mem-host-client.d.ts.map