import type { MemoryListFilters, MemoryRecord, SearchResult, ShardInfo } from "./types.js";
import type { TursoDb, TursoTx } from "./turso-db.js";
/** Active (non-trashed) rows. Legacy DBs without deleted_at treat NULL as active. */
export declare const ACTIVE_MEMORY_SQL = "(deleted_at IS NULL)";
export declare const ACTIVE_MEMORY_ALIAS_SQL = "(m.deleted_at IS NULL)";
export declare class TursoVectorSearch {
    private prepareShardDb;
    insertVectorInTransaction(tx: TursoTx, record: MemoryRecord): Promise<void>;
    insertVector(db: TursoDb, record: MemoryRecord): Promise<void>;
    searchInShard(shard: ShardInfo, queryVector: Float32Array, containerTag: string, limit: number, queryText?: string, createdAfter?: number): Promise<SearchResult[]>;
    /**
     * Keyword recall for hybrid ranking.
     * `@tursodatabase/database` does not ship FTS5, so we use tokenized LIKE
     * over content/tags (bounded tokens, ESCAPE-safe).
     */
    private keywordScores;
    /**
     * Distances for candidates the top-k scans did not already measure
     * (keyword-only hits, or a side missing from the other scan).
     */
    private distancesForIds;
    private exactScanKind;
    searchAcrossShards(shards: ShardInfo[], queryVector: Float32Array, containerTag: string, limit: number, similarityThreshold: number, queryText?: string, createdAfter?: number): Promise<{
        results: SearchResult[];
        warnings: string[];
    }>;
    /**
     * Hard-delete a memory row. Returns true when the row is gone (deleted now or
     * already missing). Returns false when IdxDelete leaves the row in place —
     * callers must not decrement vector counts. Active stuck rows are soft-deleted
     * once so age cleanup stops retrying the same broken index key.
     */
    deleteVector(db: TursoDb, memoryId: string): Promise<boolean>;
    softDeleteVector(db: TursoDb, memoryId: string, metaPatch?: Record<string, unknown>): Promise<boolean>;
    patchMemoryMetadata(db: TursoDb, memoryId: string, metaPatch: Record<string, unknown>): Promise<boolean>;
    restoreVector(db: TursoDb, memoryId: string): Promise<boolean>;
    listDeletedMemories(db: TursoDb, limit?: number): Promise<Record<string, unknown>[]>;
    purgeDeletedBefore(db: TursoDb, cutoffMs: number): Promise<string[]>;
    updateVector(db: TursoDb, memoryId: string, vector: Float32Array, tagsVector?: Float32Array): Promise<void>;
    listMemories(db: TursoDb, containerTag: string, limit: number, filters?: MemoryListFilters): Promise<Record<string, unknown>[]>;
    getAllMemories(db: TursoDb): Promise<Record<string, unknown>[]>;
    getAllMemoriesWithExtractedVectors(db: TursoDb): Promise<Array<Record<string, unknown> & {
        vector_json: string | null;
    }>>;
    getMemoryById(db: TursoDb, memoryId: string, options?: {
        includeDeleted?: boolean;
    }): Promise<Record<string, unknown> | null>;
    getMemoriesBySessionID(db: TursoDb, sessionID: string): Promise<Record<string, unknown>[]>;
    countVectors(db: TursoDb, containerTag: string): Promise<number>;
    countAllVectors(db: TursoDb): Promise<number>;
    getDistinctTags(db: TursoDb): Promise<Record<string, unknown>[]>;
    getProjectPathCounts(db: TursoDb): Promise<Array<{
        projectPath: string;
        count: number;
        containerTag: string | null;
    }>>;
    updateProjectAssociation(db: TursoDb, oldContainerTag: string, update: {
        containerTag: string;
        projectPath?: string;
        projectName?: string;
        displayName?: string;
        gitRepoUrl?: string | null;
    }): Promise<number>;
    pinMemory(db: TursoDb, memoryId: string): Promise<void>;
    unpinMemory(db: TursoDb, memoryId: string): Promise<void>;
}
export declare const tursoVectorSearch: TursoVectorSearch;
//# sourceMappingURL=vector-search.d.ts.map