/** Register a live plugin instance that depends on the shared Turso pool. */
export declare function retainPluginTurso(): void;
/**
 * Drop one plugin-instance lease.
 * @returns `true` when the caller should close the process-wide Turso pool
 *   (last live instance, or no retain was recorded — tests / direct close)
 */
export declare function releasePluginTursoLease(): boolean;
/** Current live plugin-instance lease count (test / diagnostics). */
export declare function pluginTursoRefCount(): number;
/** Reset lease count without touching connections (tests). */
export declare function resetPluginTursoRefsForTests(): void;
//# sourceMappingURL=plugin-refs.d.ts.map