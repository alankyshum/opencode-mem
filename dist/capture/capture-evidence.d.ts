/** Stream-ordered bindings prevent a queued next prompt from stealing earlier results. */
export declare class CaptureEvidenceRecorder {
    private directory;
    private delivered;
    private bindings;
    /** After execution-terminal/deleted, refuse new binds until the next authored user input. */
    private sealed;
    private chain;
    private pendingText;
    private pendingTools;
    private flushTimer;
    private flushTail;
    constructor(directory: string);
    observe(event: {
        type: string;
        properties?: any;
    }): Promise<void>;
    drain(): Promise<void>;
    private trim;
    private bind;
    private text;
    private armFlush;
    private flushPending;
    private writePending;
    private persistText;
    private tool;
    private record;
}
//# sourceMappingURL=capture-evidence.d.ts.map