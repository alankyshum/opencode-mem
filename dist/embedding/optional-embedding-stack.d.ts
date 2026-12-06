/**
 * Shared messaging for the optional local embedding stack (#525).
 *
 * `@huggingface/transformers` and `onnxruntime-node` live in optionalDependencies
 * (still installed by default). Remote-only/Docker installs should prune those
 * packages after install — do not use `--omit=optional` alone, because that also
 * drops Turso's platform-specific native bindings.
 */
export declare const OPTIONAL_EMBEDDING_PACKAGES: readonly [string, "onnxruntime-node"];
/** Packages typically removable after install for remote-only embeddings. */
export declare const PRUNEABLE_LOCAL_EMBEDDING_PATHS: readonly [string, string, string];
/** Hint appended when the optional local embedding packages are missing. */
export declare function formatMissingOptionalEmbeddingStackHint(): string;
export declare function formatMissingOptionalEmbeddingStackError(packageName: string, detail?: string): string;
/** True when a resolve/load error looks like a missing optional package. */
export declare function isMissingOptionalEmbeddingPackageError(error: unknown): boolean;
//# sourceMappingURL=optional-embedding-stack.d.ts.map