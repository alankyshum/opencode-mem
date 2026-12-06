import { type MemoryCaptureMetadata } from "./document.js";
import { type ReconcileResult, type VaultIndexEntry } from "./reconcile.js";
export interface MarkdownMemoryWriteInput extends MemoryCaptureMetadata {
    id: string;
    content: string;
    type?: string;
    tags?: string[];
    containerTag?: string;
    createdAt?: number;
    updatedAt?: number;
    source?: string;
    title?: string;
}
export interface MarkdownStatus {
    enabled: boolean;
    path: string | null;
    fileCount: number;
    lastReconcileAt: number | null;
    watcherActive: boolean;
    files: VaultIndexEntry[];
}
export declare function isMarkdownBackend(): boolean;
export declare function getMarkdownPath(): string | null;
/** Write plugin-owned memory file before indexing. */
export declare function writeMemoryMarkdownFile(input: MarkdownMemoryWriteInput): string;
/**
 * Delete the vault file for a memory. Prefers `metadata.markdownRelPath` when
 * provided (imported wiki pages); otherwise falls back to `{id}.md`.
 */
export declare function deleteMemoryMarkdownFile(id: string, markdownRelPath?: string | null): boolean;
export declare function startMarkdownBackend(): Promise<ReconcileResult | null>;
export declare function stopMarkdownBackend(): void;
export declare function getMarkdownStatus(): Promise<MarkdownStatus>;
export declare function reindexMarkdownVault(): Promise<ReconcileResult>;
//# sourceMappingURL=backend.d.ts.map