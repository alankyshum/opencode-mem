/** Default abort deadline for external (manual API) profile cleanup. */
export declare const EXTERNAL_PROFILE_CLEANUP_TIMEOUT_MS = 60000;
/** Abort deadline for OpenCode-session profile cleanup. */
export declare const OPENCODE_PROFILE_CLEANUP_TIMEOUT_MS = 300000;
/**
 * Max clamp for `userProfileCleanupTimeoutMs` (and the Web UI fetch budget for
 * `/ai-cleanup`). Keep the browser timeout at least this high so a raised
 * backend deadline is never undercut by the frontend.
 */
export declare const USER_PROFILE_CLEANUP_TIMEOUT_MS_MAX = 600000;
/**
 * Node `server.timeout` must sit above every cleanup deadline so the HTTP idle
 * timer does not abort a still-running provider call.
 */
export declare function resolveNodeHttpIdleTimeoutMs(externalCleanupTimeoutMs?: number): number;
/** Default idle timeout when no config is loaded yet. */
export declare const NODE_HTTP_IDLE_TIMEOUT_MS: number;
//# sourceMappingURL=request-timeouts.d.ts.map