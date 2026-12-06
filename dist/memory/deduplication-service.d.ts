interface DuplicateGroup {
    representative: {
        id: string;
        content: string;
        containerTag: string;
        createdAt: number;
    };
    duplicates: Array<{
        id: string;
        content: string;
        similarity: number;
    }>;
}
interface DeduplicationResult {
    exactDuplicatesDeleted: number;
    nearDuplicateGroups: DuplicateGroup[];
}
type PreparedMemory = {
    id: string;
    content: string;
    containerTag: string;
    createdAt: number;
    vector: Float32Array;
};
/**
 * Prepare unique post-exact-dedupe memories once: parse each vector a single
 * time and group by container tag so near-dup scanning never re-parses JSON.
 */
export declare function prepareMemoriesForNearDuplicateScan(memories: ReadonlyArray<Record<string, unknown> & {
    vector_json?: unknown;
}>): Map<string, PreparedMemory[]>;
export declare function findNearDuplicateGroups(byTag: Map<string, PreparedMemory[]>, threshold: number, options?: {
    yieldEvery?: number;
}): Promise<DuplicateGroup[]>;
export declare class DeduplicationService {
    private isRunning;
    detectAndRemoveDuplicates(): Promise<DeduplicationResult>;
    getStatus(): {
        enabled: boolean;
        threshold: number;
        isRunning: boolean;
    };
}
export declare const deduplicationService: DeduplicationService;
export {};
//# sourceMappingURL=deduplication-service.d.ts.map