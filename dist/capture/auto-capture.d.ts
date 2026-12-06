import type { MemPluginInput } from "../host/mem-host.js";
import { type ToolCallInfo } from "./capture-tool-evidence.js";
export interface PerformAutoCaptureOptions {
    /**
     * Skip this job if it has not started yet once the signal aborts (e.g. the
     * plugin is disposing). In-flight captures are NOT cancelled: model
     * requests were never cancellable and keep their original semantics.
     */
    signal?: AbortSignal;
    /**
     * Prefer durable ready evidence over a live host transcript lookup.
     * Used after session deletion and same-project startup replay, where the
     * host session is already gone. Normal idle capture keeps the live path.
     */
    preferSavedEvidence?: boolean;
}
export declare function performAutoCapture(ctx: MemPluginInput, sessionID: string, directory: string, options?: PerformAutoCaptureOptions): Promise<void>;
/**
 * Wait until every capture job that has already been enqueued finishes.
 * Used by plugin dispose so the last `memoryClient.close()` (refcount → 0)
 * does not race an in-flight capture that was intentionally left uncancellable.
 */
export declare function awaitCaptureDrain(): Promise<void>;
export declare function extractAIContent(messages: any[]): {
    textResponses: string[];
    toolCalls: ToolCallInfo[];
};
export declare function getAutoCaptureMarkdownBudget(totalRequestBytes?: number): number;
export declare function buildBoundedSummaryPrompt(context: string, systemPrompt: string, schema: unknown, totalRequestBytes?: number): string;
/** Build auto-capture markdown context, capped to autoCaptureMaxContextBytes (UTF-8). */
export declare function buildMarkdownContext(userPrompt: string, textResponses: string[], toolCalls: ToolCallInfo[], latestMemory: string | null, maxContextBytes?: number): string;
export declare function buildCaptureSystemPrompt(langName: string): string;
//# sourceMappingURL=auto-capture.d.ts.map