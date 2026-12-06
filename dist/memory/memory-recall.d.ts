import { type MemoryScope } from "./client.js";
export type RecallMode = "relevant" | "both";
export type RecallScopeSetting = "project" | "all-projects" | "default";
export interface RecallMemory {
    id: string;
    memory: string;
    similarity?: number;
    /** How the row was chosen: semantic search vs newest-N fill/fallback. */
    selection?: "recent" | "semantic";
    createdAt?: number | string;
    projectName?: string;
    containerTag?: string;
    metadata?: Record<string, unknown>;
    sessionId?: string;
}
export declare const PROJECT_BOOST = 0.05;
export declare function resolveRecallScope(recallScope: RecallScopeSetting, defaultScope: "project" | "all-projects"): MemoryScope;
export declare function applyProjectBoost(results: RecallMemory[], currentContainerTag: string, boost?: number): RecallMemory[];
export declare function filterRecallResults(results: RecallMemory[], filters: {
    excludeSessionId?: string;
    createdAfter?: number;
}): RecallMemory[];
export declare function mergeBoth(relevant: RecallMemory[], recent: RecallMemory[], maxMemories: number): RecallMemory[];
export interface LoadRecallOptions {
    containerTag: string;
    sessionID: string;
    queryText: string | null;
    maxMemories: number;
    recall: RecallMode;
    recallScope: RecallScopeSetting;
    defaultScope: "project" | "all-projects";
    excludeCurrentSession: boolean;
    maxAgeDays?: number;
    similarityThreshold: number;
}
/**
 * Select memories for chat auto-injection according to chatMessage.recall.
 * Falls back to recent listing when relevant/both is requested but no query text
 * is available (e.g. V2 context rehydrate without a fresh prompt), or semantic
 * search fails. Successful searches with no eligible matches are not failures.
 */
export declare function loadRecallMemories(opts: LoadRecallOptions): Promise<RecallMemory[]>;
/** Convenience wrapper using CONFIG + session prompt text. */
export declare function loadRecallMemoriesForSession(containerTag: string, sessionID: string, queryText: string | null): Promise<RecallMemory[]>;
//# sourceMappingURL=memory-recall.d.ts.map