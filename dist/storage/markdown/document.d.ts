export interface MemoryCaptureMetadata {
    promptId?: string;
    sessionID?: string;
    captureTimestamp?: number;
}
/** Only persist well-formed capture provenance; other metadata stays in the index. */
export declare function readCaptureMetadata(input: Record<string, unknown>): MemoryCaptureMetadata;
export interface MemoryMarkdownFrontmatter extends MemoryCaptureMetadata {
    id?: string;
    type?: string;
    tags?: string[];
    containerTag?: string;
    createdAt?: number;
    updatedAt?: number;
    source?: string;
    title?: string;
    [key: string]: unknown;
}
export interface ParsedMemoryMarkdown {
    frontmatter: MemoryMarkdownFrontmatter;
    body: string;
    /** True when the file had a YAML frontmatter fence. */
    hasFrontmatter: boolean;
}
export interface PackMemoryMarkdownInput extends MemoryCaptureMetadata {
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
/** Pack a memory into Markdown with YAML frontmatter (Skills-style). */
export declare function packMemoryMarkdown(input: PackMemoryMarkdownInput): string;
/** Parse Markdown with optional YAML frontmatter. */
export declare function parseMemoryMarkdown(raw: string): ParsedMemoryMarkdown;
/** Stable id for vault notes without an explicit frontmatter id. */
export declare function markdownIdFromRelPath(relPath: string): string;
export declare function titleFromRelPath(relPath: string): string;
export declare function contentHash(content: string): string;
//# sourceMappingURL=document.d.ts.map