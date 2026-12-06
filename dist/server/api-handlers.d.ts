import type { MemoryType } from "../types/index.js";
import type { UserProfileData } from "../profile/user-profile/types.js";
import { collectDailyStats, collectProfileStats, collectShardStats, type CollectDailyStatsOptions } from "../memory/stats-service.js";
import { getMarkdownStatus } from "../storage/markdown/backend.js";
import type { ReconcileResult } from "../storage/markdown/reconcile.js";
interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
}
interface Memory {
    id: string;
    content: string;
    type?: string;
    tags?: string[];
    createdAt: string;
    updatedAt?: string;
    metadata?: Record<string, unknown>;
    displayName?: string;
    userName?: string;
    userEmail?: string;
    projectPath?: string;
    projectName?: string;
    gitRepoUrl?: string;
    isPinned?: boolean;
}
interface TagInfo {
    tag: string;
    tags?: string[];
    displayName?: string;
    userName?: string;
    userEmail?: string;
    projectPath?: string;
    projectName?: string;
    gitRepoUrl?: string;
}
interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    shardsRead?: number;
}
export declare function handleListTags(): Promise<ApiResponse<{
    project: TagInfo[];
    user: TagInfo[];
}>>;
/**
 * Give a tag a human label. The label is stored once per tag instead of being
 * rewritten onto every memory row, so later captures cannot resurrect the
 * capture-time display_name.
 */
export declare function handleSetTagLabel(containerTag: string, displayName: string): Promise<ApiResponse<{
    tag: string;
    displayName: string;
}>>;
export declare function handleListMemories(tag?: string | string[], page?: number, pageSize?: number, includePrompts?: boolean, createdAfter?: number): Promise<ApiResponse<PaginatedResponse<Memory | any>>>;
export declare function handleAddMemory(data: {
    content: string;
    containerTag: string;
    type?: MemoryType;
    tags?: string[];
    displayName?: string;
    userName?: string;
    userEmail?: string;
    projectPath?: string;
    projectName?: string;
    gitRepoUrl?: string;
}): Promise<ApiResponse<{
    id: string;
}>>;
export declare function handleDeleteMemory(id: string, cascade?: boolean): Promise<ApiResponse<{
    deletedPrompt: boolean;
}>>;
export declare function handleListTrash(limit?: number): Promise<ApiResponse<Array<{
    id: string;
    content: string;
    deletedAt: number;
    mergedInto?: string;
    supersededBy?: string;
    projectName?: string;
    containerTag: string;
}>>>;
export declare function handleRestoreMemory(id: string): Promise<ApiResponse<{
    restored: boolean;
}>>;
export declare function handleBulkDelete(ids: string[], cascade?: boolean): Promise<ApiResponse<{
    deleted: number;
}>>;
export declare function handleUpdateMemory(id: string, data: {
    content?: string;
    type?: MemoryType;
    tags?: string[];
}): Promise<ApiResponse<void>>;
export declare function handleGetMemory(id: string): Promise<ApiResponse<Memory>>;
export declare function handleMarkdownStatus(): Promise<ApiResponse<Awaited<ReturnType<typeof getMarkdownStatus>>>>;
export declare function handleMarkdownReindex(): Promise<ApiResponse<ReconcileResult>>;
interface FormattedPrompt {
    type: "prompt";
    id: string;
    sessionId: string;
    content: string;
    createdAt: string;
    projectPath: string | null;
    linkedMemoryId: string | null;
    similarity?: number;
    isContext?: boolean;
}
interface FormattedMemory {
    type: "memory";
    id: string;
    content: string;
    memoryType?: string;
    tags?: string[];
    createdAt: string;
    updatedAt?: string;
    similarity?: number;
    metadata?: Record<string, unknown>;
    displayName?: string;
    userName?: string;
    userEmail?: string;
    projectPath?: string;
    projectName?: string;
    gitRepoUrl?: string;
    isPinned?: boolean;
    linkedPromptId?: string;
    isContext?: boolean;
}
type SearchResultItem = FormattedPrompt | FormattedMemory;
export declare function handleSearch(query: string, tag?: string | string[], page?: number, pageSize?: number, createdAfter?: number): Promise<ApiResponse<PaginatedResponse<SearchResultItem>>>;
export declare function handleStats(options?: Pick<CollectDailyStatsOptions, "logDir" | "now"> & {
    probe?: boolean;
}): Promise<ApiResponse<{
    total: number;
    byScope: {
        user: number;
        project: number;
    };
    byType: Record<string, number>;
    generatedAt: string;
    shards: Awaited<ReturnType<typeof collectShardStats>>["shards"];
    profile: Awaited<ReturnType<typeof collectProfileStats>>;
    daily: ReturnType<typeof collectDailyStats>;
    dailyError?: string;
}>>;
export declare function handlePinMemory(id: string): Promise<ApiResponse<void>>;
export declare function handleUnpinMemory(id: string): Promise<ApiResponse<void>>;
export declare function handleRunCleanup(): Promise<ApiResponse<{
    deletedCount: number;
    userCount: number;
    projectCount: number;
    aiSessionsDeleted?: number;
}>>;
export declare function handleRunDeduplication(): Promise<ApiResponse<{
    exactDuplicatesDeleted: number;
    nearDuplicateGroups: any[];
}>>;
export declare function handleDreamingStatus(): Promise<ApiResponse<ReturnType<(typeof import("../memory/dreaming-service.js"))["dreamingService"]["getStatus"]>>>;
export declare function handleRunDreaming(directory?: string): Promise<ApiResponse<Awaited<ReturnType<(typeof import("../memory/dreaming-service.js"))["dreamingService"]["run"]>>>>;
export declare function handleDetectMigration(): Promise<ApiResponse<{
    needsMigration: boolean;
    configDimensions: number;
    configModel: string;
    configFingerprint: string;
    shardMismatches: any[];
}>>;
export declare function handleRunMigration(strategy: "fresh-start" | "re-embed", options?: {
    force?: boolean;
}): Promise<ApiResponse<{
    success: boolean;
    strategy: string;
    deletedShards: number;
    reEmbeddedMemories: number;
    duration: number;
    error?: string;
}>>;
export declare function handleDeletePrompt(id: string, cascade?: boolean): Promise<ApiResponse<{
    deletedMemory: boolean;
}>>;
export declare function handleBulkDeletePrompts(ids: string[], cascade?: boolean): Promise<ApiResponse<{
    deleted: number;
}>>;
export declare function handleGetUserProfile(userId?: string): Promise<ApiResponse<any>>;
export declare function handleGetProfileChangelog(profileId: string, limit?: number): Promise<ApiResponse<any[]>>;
export declare function handleGetProfileSnapshot(changelogId: string): Promise<ApiResponse<any>>;
export declare function handleRefreshProfile(userId?: string): Promise<ApiResponse<any>>;
export declare function handleAICleanup(userId?: string, includeIds?: string[], profileVersion?: number): Promise<ApiResponse<any>>;
/**
 * Merge an AI-cleanup result into a full profile.
 * When includeIds is set, only scoped items are mutated; everything else is preserved.
 */
export declare function mergeCleanupIntoProfile(args: {
    currentProfile: UserProfileData;
    oldProfileData: UserProfileData;
    cleanedData: UserProfileData;
    includeIds?: string[];
    acceptedMerged?: string[][];
    acceptedRemoved?: string[];
    allMerged?: Array<{
        ids: string[];
        result: string;
    }>;
    allRemovedIds?: string[];
    /** True when the client sent acceptance arrays (even if empty = reject all). */
    explicitAcceptance?: boolean;
}): UserProfileData;
export declare function handleApplyCleanup(userId?: string, body?: any): Promise<ApiResponse<any>>;
export declare function handleUpdateProfileItem(body?: any): Promise<ApiResponse<any>>;
export type ProviderDirectoryEntry = {
    id: string;
    name: string;
    connected: boolean;
    models: Array<{
        id: string;
        name: string;
    }>;
};
export interface ModelProviderStatus {
    /** True when opencodeProvider + explicit opencodeModel are set (not "inherit"). */
    configured: boolean;
    /** True when memoryModel + memoryApiUrl are set (external manual path). */
    externalConfigured: boolean;
    providerID: string | null;
    modelID: string | null;
}
export interface ModelProviderCatalog extends ModelProviderStatus {
    available: boolean;
    reason?: string;
    providers: Array<{
        id: string;
        name: string;
        connected: boolean;
        models: Array<{
            id: string;
            name: string;
        }>;
    }>;
}
/** Keep the first entry per model id so keyed UI lists cannot crash (#535). */
export declare function dedupeProviderModelsById(models: Array<{
    id: string;
    name: string;
}>): Array<{
    id: string;
    name: string;
}>;
export declare function normalizeProviderDirectory(providers: ProviderDirectoryEntry[]): ProviderDirectoryEntry[];
export declare function handleGetModelProvider(loadDirectory?: () => Promise<ProviderDirectoryEntry[]>): Promise<ApiResponse<ModelProviderCatalog>>;
export declare function handleSetModelProvider(body: unknown, projectDirectory?: string, reloadConfig?: () => void): Promise<ApiResponse<{
    writtenTo: string;
    providerID: string;
    modelID: string;
    requiresReload: boolean;
}>>;
declare function skillToApi(skill: {
    id: string;
    name: string;
    description: string;
    content: string;
    autoinvoke: boolean;
    enabled: boolean;
    containerTag: string | null;
    createdAt: number;
    updatedAt: number;
}): {
    id: string;
    name: string;
    description: string;
    content: string;
    autoinvoke: boolean;
    enabled: boolean;
    containerTag: string | null;
    createdAt: string;
    updatedAt: string;
};
export declare function handleListSkills(options?: {
    containerTag?: string;
    enabledOnly?: boolean;
}): Promise<ApiResponse<{
    items: ReturnType<typeof skillToApi>[];
}>>;
export declare function handleGetSkill(id: string): Promise<ApiResponse<ReturnType<typeof skillToApi>>>;
export declare function handleCreateSkill(body: {
    id?: string;
    name?: string;
    description?: string;
    content?: string;
    autoinvoke?: boolean;
    enabled?: boolean;
    containerTag?: string | null;
}): Promise<ApiResponse<ReturnType<typeof skillToApi>>>;
export declare function handleUpdateSkill(id: string, body: {
    name?: string;
    description?: string;
    content?: string;
    autoinvoke?: boolean;
    enabled?: boolean;
    containerTag?: string | null;
}): Promise<ApiResponse<ReturnType<typeof skillToApi>>>;
export declare function handleDeleteSkill(id: string): Promise<ApiResponse<{
    deleted: boolean;
}>>;
export declare function handleSkillsCatalogIndex(): Promise<ApiResponse<{
    skills: Array<{
        name: string;
        version: string;
        files: string[];
    }>;
}>>;
export declare function handleSkillsCatalogFile(id: string): Promise<ApiResponse<{
    markdown: string;
}>>;
export {};
//# sourceMappingURL=api-handlers.d.ts.map