/** Structured fields for log payloads so callers keep `error` + stack/cause. */
export declare function serializeError(error: unknown): {
    error: string;
    name?: string;
    stack?: string;
    cause?: string;
};
/**
 * Log without letting a logger failure escape. `log()` initialises the log
 * directory lazily and can throw on ENOSPC/EACCES; callers on a teardown path
 * must never let a diagnostic write skip the work that follows it.
 */
export declare function safeLog(message: string, data?: unknown): void;
export declare function log(message: string, data?: unknown): void;
//# sourceMappingURL=logger.d.ts.map