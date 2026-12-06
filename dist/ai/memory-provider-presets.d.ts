/**
 * Shared endpoint/model defaults for OpenAI-compatible memory provider presets,
 * plus an optional user registry for additional vendor ids (config-only).
 *
 * Kept as a leaf module so `config.ts` can resolve key-only presets into
 * runtime `CONFIG.memoryModel` / `CONFIG.memoryApiUrl` without importing
 * provider classes (which pull in session managers that read `CONFIG`).
 */
export declare const MEMORY_PROVIDER_PRESET_IDS: readonly ["orcarouter", "atlas-cloud", "cheaper-inference", "api-route", "runcrate", "cloudgpu", "standardcompute", "martllm", "aigrow", "teamorouter", "onomeo", "llmtr", "morse", "worldrouter", "requesty"];
export type MemoryProviderPresetId = (typeof MEMORY_PROVIDER_PRESET_IDS)[number];
export interface MemoryProviderPresetDefaults {
    apiUrl: string;
    model: string;
    /**
     * Reject bare model ids that lack a `vendor/model` namespace.
     * OrcaRouter returns `model_not_found` for names like `gpt-4o-mini`.
     */
    requiresNamespacedModel?: boolean;
    /** Used in namespaced-model validation errors. */
    label?: string;
    /** Environment variables tried in order when `memoryApiKey` is omitted. */
    envKeys?: readonly string[];
}
/** Wire protocol for a user-registered memory provider. Defaults to openai-chat. */
export type MemoryProviderRegistryProtocol = "openai-chat" | "openai-responses" | "anthropic" | "minimax";
export interface MemoryProviderRegistryEntry {
    /** Defaults to `openai-chat` when omitted. */
    protocol?: MemoryProviderRegistryProtocol;
    apiUrl: string;
    model: string;
    requiresNamespacedModel?: boolean;
    label?: string;
    envKeys?: readonly string[];
}
export declare const MEMORY_PROVIDER_PRESET_DEFAULTS: Record<MemoryProviderPresetId, MemoryProviderPresetDefaults>;
export declare function setMemoryProviderUserRegistry(registry: Readonly<Record<string, MemoryProviderRegistryEntry>> | undefined): void;
export declare function isMemoryProviderPreset(provider: string | undefined): provider is MemoryProviderPresetId;
export declare function isUserRegisteredMemoryProvider(provider: string | undefined): boolean;
/** Builtin preset or user registry entry — key-only configs are allowed. */
export declare function isKeyOnlyMemoryProvider(provider: string | undefined): boolean;
export declare function resolveMemoryProviderPresetDefaults(provider: string | undefined): MemoryProviderPresetDefaults | undefined;
export declare function resolveMemoryProviderRegistryProtocol(provider: string | undefined): MemoryProviderRegistryProtocol;
/**
 * First configured environment variable for a preset, including empty string.
 * Unset variables are skipped until one is set.
 */
export declare function resolveMemoryProviderPresetApiKey(provider: string | undefined): string | undefined;
export declare function normalizeMemoryProviders(value: unknown): Record<string, MemoryProviderRegistryEntry>;
//# sourceMappingURL=memory-provider-presets.d.ts.map