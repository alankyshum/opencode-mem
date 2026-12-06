import { z } from "zod";
export declare const DREAMING_MAX_GROUP_SIZE = 5;
/**
 * Resolve explicit soft-delete targets for a dreaming merge/update/supersede.
 * Empty, omitted, or entirely invalid dropIds never expand to "everyone else".
 * Returns null when there is nothing safe to drop (caller must skip mutation).
 */
export declare function resolveDreamingDropIds(memberIds: Set<string>, keepId: string, dropIds: string[] | undefined): string[] | null;
export interface DreamingNearDupGroup {
    representative: {
        id: string;
        content: string;
        containerTag: string;
        createdAt: number;
        isPinned: boolean;
        scope: "user" | "project";
    };
    duplicates: Array<{
        id: string;
        content: string;
        similarity: number;
        isPinned: boolean;
        containerTag: string;
        createdAt: number;
    }>;
}
export type DreamingMemoryEntry = {
    id: string;
    content: string;
    containerTag: string;
    createdAt: number;
    vector: Float32Array;
};
/**
 * Pure grouping used by dreaming (and unit tests). Pinned rows must be
 * excluded by the caller before invoking this.
 */
export declare function groupRelatedMemoryEntries(entries: DreamingMemoryEntry[], options: {
    threshold: number;
    allowCrossTag: boolean;
    scope: "user" | "project";
    maxGroupSize?: number;
}): DreamingNearDupGroup[];
export interface DreamingRunResult {
    groupsConsidered: number;
    groupsMerged: number;
    groupsSkipped: number;
    groupsFailed: number;
    groupsFlagged: number;
    memoriesSoftDeleted: number;
}
declare const dreamingActionSchema: z.ZodObject<{
    action: z.ZodEnum<{
        flag: "flag";
        update: "update";
        merge: "merge";
        supersede: "supersede";
        keep: "keep";
    }>;
    content: z.ZodOptional<z.ZodString>;
    keepId: z.ZodOptional<z.ZodString>;
    dropIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
type DreamingAction = z.infer<typeof dreamingActionSchema>;
/**
 * Resolve a consolidation decision for one group. Tries configured channels in
 * auto-capture order. On empty OpenCode structured output, retries once without
 * `opencodeVariant`, then falls through to the other channel when configured.
 */
export declare function decideDreamingAction(group: DreamingNearDupGroup, directory?: string): Promise<DreamingAction>;
export declare function isDreamingCrossProjectEnabled(): boolean;
/**
 * Group related memories for dreaming. Uses dreaming.relatedThreshold
 * (not deduplicationSimilarityThreshold). Cross-project grouping is opt-in /
 * follows memory.defaultScope; user-scope never mixes with project-scope.
 */
export declare function findNearDuplicateGroupsForDreaming(): Promise<DreamingNearDupGroup[]>;
export declare function buildMergePrompt(group: DreamingNearDupGroup): string;
export declare class DreamingService {
    private isRunning;
    getStatus(): {
        enabled: boolean | undefined;
        intervalHours: number;
        maxGroupsPerRun: number;
        trashRetentionDays: number;
        relatedThreshold: number;
        crossProject: boolean | undefined;
        crossProjectEffective: boolean;
        isRunning: boolean;
        lastRunAt: number | null;
    };
    shouldRun(): Promise<boolean>;
    maybeRun(directory?: string): Promise<DreamingRunResult | null>;
    /** Manual or gated run. Does not re-check interval; caller uses maybeRun for that. */
    run(directory?: string): Promise<DreamingRunResult>;
    private applyFlag;
    private applyDreamingAction;
}
export declare const dreamingService: DreamingService;
export {};
//# sourceMappingURL=dreaming-service.d.ts.map