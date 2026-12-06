/** Fields that define the embedding vector space (persisted + cache key). */
export type EmbeddingConfigFingerprintParts = {
    model?: string;
    pooling?: string;
    queryPrefix?: string;
    documentPrefix?: string;
    useTaskPrefixes?: boolean;
    dtype?: string;
    dimensions?: number;
};
export declare const EMBEDDING_CONFIG_FINGERPRINT_KEY = "embedding_config_fingerprint";
/**
 * Stable fingerprint for embedding config. Changing any field that alters the
 * vector space (model, dims, pooling, prefixes, dtype) invalidates caches and
 * triggers shard migration when persisted in `shard_metadata`.
 */
export declare function computeEmbeddingConfigFingerprint(parts?: EmbeddingConfigFingerprintParts): string;
/**
 * Synthesize a 2.x-era fingerprint for shards that never stored one.
 * Assumes unprefixed vectors (`useTaskPrefixes: false`, empty custom prefixes)
 * while keeping current pooling/dtype so a prefixes-only 3.0 flip is detected
 * without forcing re-embed when users keep `embeddingUseTaskPrefixes: false`.
 */
export declare function legacyEmbeddingConfigFingerprint(storedModel: string, storedDimensions: number): string;
/** Prefer the stored fingerprint; otherwise synthesize the 2.x legacy value. */
export declare function resolveStoredEmbeddingFingerprint(storedFingerprint: string | null | undefined, storedModel: string, storedDimensions: number): string;
//# sourceMappingURL=embedding-config-fingerprint.d.ts.map