/** Recover shard files left mid-swap by a crashed re-embed migration. */
export declare function recoverInterruptedReembedSwaps(): Promise<void>;
export type EmbeddingMismatchReason = "dimensions" | "embedding_config";
export interface DimensionMismatch {
    needsMigration: boolean;
    configDimensions: number;
    configModel: string;
    configFingerprint: string;
    shardMismatches: Array<{
        shardId: number;
        dbPath: string;
        storedDimensions: number;
        storedModel: string;
        storedFingerprint: string;
        reason: EmbeddingMismatchReason;
        vectorCount: number;
    }>;
}
export interface MigrateToNewModelOptions {
    force?: boolean;
}
export interface MigrationProgress {
    phase: "preparing" | "re-embedding" | "cleanup" | "complete";
    processed: number;
    total: number;
    currentShard?: string;
}
export interface MigrationResult {
    success: boolean;
    strategy: "fresh-start" | "re-embed";
    deletedShards: number;
    reEmbeddedMemories: number;
    duration: number;
    error?: string;
}
export declare class MigrationService {
    private isRunning;
    private progressCallback?;
    detectDimensionMismatch(): Promise<DimensionMismatch>;
    migrateToNewModel(strategy: "fresh-start" | "re-embed", progressCallback?: (progress: MigrationProgress) => void, options?: MigrateToNewModelOptions): Promise<MigrationResult>;
    private listAllShards;
    private readShardEmbeddingState;
    /** Force path: treat every readable shard as needing migration. */
    private collectAllShardsForMigration;
    private freshStartMigration;
    private reEmbedMigration;
    private rebuildShardSafely;
    private reportProgress;
    getStatus(): {
        isRunning: boolean;
        configModel: string;
        configDimensions: number;
    };
}
export declare const migrationService: MigrationService;
//# sourceMappingURL=migration-service.d.ts.map