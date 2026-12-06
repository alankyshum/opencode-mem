/**
 * Format a memory creation timestamp as a UTC `YYYY-MM-DD` calendar date.
 * Numeric values are treated as epoch milliseconds. ISO strings without a
 * timezone offset are interpreted as UTC (not local), matching safeToISOString
 * callers that already emit Z-suffixed values.
 */
export declare function formatMemoryCreatedDate(value: unknown): string | null;
type MemoryProvenance = {
    id?: unknown;
    createdAt?: unknown;
    projectName?: unknown;
};
export declare function buildMemoryProvenanceAttributes(mem: MemoryProvenance): string;
export declare function buildMemoryProvenanceSuffix(mem: MemoryProvenance): string;
export {};
//# sourceMappingURL=memory-provenance.d.ts.map