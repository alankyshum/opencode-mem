export declare const MAX_CAPTURE_TOOL_RESULT_BYTES = 2048;
export declare const MAX_CAPTURE_TOOL_EVIDENCE_BYTES = 16384;
export declare const MAX_CAPTURE_TOOL_CALLS = 32;
export declare const MAX_CAPTURE_SUMMARY_BYTES = 8192;
export interface ToolCallInfo {
    name: string;
    input: string;
    status?: string;
    output?: string;
}
/** Read only supported textual results, never attachments or arbitrary metadata. */
export declare function extractToolOutcome(state: any): Pick<ToolCallInfo, "status" | "output">;
/** Whole records only: keep early context and recent recovery, label any gap. */
export declare function buildToolEvidenceBlock(toolCalls: ToolCallInfo[], maxBytes?: number): string;
/** Reject rather than chop away a failure/caveat. Existing fallback/retry applies. */
export declare function validateCaptureSummary<T extends {
    summary: string;
    type: string;
    tags: string[];
}>(result: T): T;
//# sourceMappingURL=capture-tool-evidence.d.ts.map