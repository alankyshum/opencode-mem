interface MemoryResultMinimal {
    similarity?: number;
    selection?: "recent" | "semantic";
    memory?: string;
    chunk?: string;
    id?: string;
    createdAt?: number | string;
    projectName?: string;
}
interface MemoriesResponseMinimal {
    results?: MemoryResultMinimal[];
}
export declare function formatContextForPrompt(userId: string | null, projectMemories: MemoriesResponseMinimal): Promise<string>;
export {};
//# sourceMappingURL=context.d.ts.map