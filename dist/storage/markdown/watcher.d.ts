export declare class MarkdownVaultWatcher {
    private watcher;
    private vaultRoot;
    private debounceTimer;
    private pendingRels;
    private fullRescan;
    private readonly pendingSelfWrites;
    private readonly debounceMs;
    private running;
    constructor(debounceMs?: number);
    get active(): boolean;
    /** Suppress watcher reactions for plugin-owned writes. */
    noteSelfWrite(relPath: string): void;
    start(vaultRoot: string): void;
    stop(): void;
    private onFsEvent;
    private looksLikeDeleteOfMarkdown;
    private scheduleFlush;
    private flush;
}
export declare const markdownVaultWatcher: MarkdownVaultWatcher;
//# sourceMappingURL=watcher.d.ts.map