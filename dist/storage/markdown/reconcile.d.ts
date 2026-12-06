export interface ReconcileResult {
    scanned: number;
    upserted: number;
    unchanged: number;
    deleted: number;
    /** Missing files are not evidence of deletion when the inventory is unsafe. */
    deletionSkipped?: "empty-vault" | "incomplete-scan";
    errors: Array<{
        path: string;
        error: string;
    }>;
    finishedAt: number;
}
export interface VaultIndexEntry {
    id: string;
    relPath: string;
    title?: string;
    mtimeMs: number;
    source?: string;
    containerTag?: string;
}
export declare function getLastReconcileAt(): number | null;
export declare function reconcileMarkdownVault(): Promise<ReconcileResult>;
export declare function listVaultIndexEntries(): Promise<VaultIndexEntry[]>;
export declare function reindexVaultFile(relPath: string): Promise<void>;
//# sourceMappingURL=reconcile.d.ts.map