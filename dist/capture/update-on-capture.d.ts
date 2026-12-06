import type { MemoryType } from "../types/index.js";
export type UpdateOnCaptureAction = "add" | "update" | "supersede";
export interface UpdateOnCaptureCandidate {
    id: string;
    content: string;
    similarity: number;
    isPinned?: boolean;
}
export interface UpdateOnCaptureDecision {
    action: UpdateOnCaptureAction;
    targetId?: string;
    content?: string;
    reason?: string;
}
export type UpdateOnCaptureMemoryClient = {
    addMemory: (content: string, containerTag: string, metadata?: Record<string, unknown>) => Promise<{
        success: boolean;
        id?: string;
        error?: string;
    }>;
    updateMemory: (id: string, data: {
        content?: string;
        type?: MemoryType;
        tags?: string[];
        metadataPatch?: Record<string, unknown>;
    }) => Promise<{
        success: boolean;
        error?: string;
    }>;
    deleteMemory: (memoryId: string, metaPatch?: Record<string, unknown>) => Promise<{
        success: boolean;
        error?: string;
    }>;
    getMemoryById: (memoryId: string) => Promise<{
        success: boolean;
        memory?: {
            id: string;
            content: string;
            isPinned: boolean;
        };
        error?: string;
    }>;
};
export interface PersistCaptureInput {
    summary: string;
    type: string;
    tags: string[];
    containerTag: string;
    metadata: {
        source: "auto-capture";
        type: MemoryType | string;
        tags: string[];
        sessionID: string;
        promptId: string;
        captureTimestamp: number;
        displayName?: string;
        userName?: string;
        userEmail?: string;
        projectPath?: string;
        projectName?: string;
        gitRepoUrl?: string;
    };
}
/** Drop pinned rows and truncate to the configured candidate cap. */
export declare function filterUpdateOnCaptureCandidates(candidates: UpdateOnCaptureCandidate[], maxCandidates?: number): UpdateOnCaptureCandidate[];
export declare function buildUpdateOnCaptureDecisionPrompt(summary: string, candidates: UpdateOnCaptureCandidate[]): string;
/**
 * Apply an LLM decision. Invalid update/supersede targets fall back to add.
 * Returns the persisted memory id (new or updated).
 */
export declare function applyUpdateOnCaptureDecision(client: UpdateOnCaptureMemoryClient, decision: UpdateOnCaptureDecision, input: PersistCaptureInput, candidateIds: Set<string>): Promise<{
    success: boolean;
    id?: string;
    action: UpdateOnCaptureAction;
    error?: string;
}>;
//# sourceMappingURL=update-on-capture.d.ts.map