export interface VaultFileInfo {
    /** Path relative to vault root, using forward slashes. */
    relPath: string;
    absPath: string;
    mtimeMs: number;
    size: number;
}
export interface VaultScanResult {
    files: VaultFileInfo[];
    /** A partial inventory must never be used to infer that memories were deleted. */
    errors: Array<{
        path: string;
        error: string;
    }>;
}
export declare function assertInsideVault(vaultRoot: string, candidateAbs: string): string;
export declare function absPathForRel(vaultRoot: string, relPath: string): string;
export declare function ensureVaultDir(vaultRoot: string): void;
export declare function scanMarkdownVault(vaultRoot: string): VaultScanResult;
/** Best-effort listing for display; reconciliation must use the scan's errors too. */
export declare function listMarkdownFiles(vaultRoot: string): VaultFileInfo[];
export declare function readVaultFile(vaultRoot: string, relPath: string): string;
export declare function writeVaultFile(vaultRoot: string, relPath: string, content: string): string;
export declare function deleteVaultFile(vaultRoot: string, relPath: string): boolean;
/** Flat plugin-owned memory filename under vault root. */
export declare function pluginMemoryRelPath(id: string): string;
export declare function vaultRelFromAbs(vaultRoot: string, absPath: string): string;
export declare function isMarkdownPath(path: string): boolean;
/** True if path segment list would be skipped during listing. */
export declare function isIgnoredVaultSegment(name: string): boolean;
export declare function pathSep(): string;
//# sourceMappingURL=vault.d.ts.map