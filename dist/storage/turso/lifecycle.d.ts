export { retainPluginTurso, pluginTursoRefCount, resetPluginTursoRefsForTests, } from "./plugin-refs.js";
/**
 * Drop one plugin-instance lease. Closes the process-wide pool only when the
 * last live instance is gone (or when no retain was recorded — tests / force
 * close via `memoryClient.close()`).
 *
 * @returns `true` when connections were closed and manager caches invalidated
 */
export declare function releasePluginTurso(): Promise<boolean>;
export declare function closeTursoAndInvalidateCaches(): Promise<void>;
//# sourceMappingURL=lifecycle.d.ts.map