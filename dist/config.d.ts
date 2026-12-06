import { isPlaceholderApiKey } from "./ai/api-key-placeholder.js";
import type { AIProviderType } from "./ai/ai-provider-type.js";
import { type MemoryProviderRegistryEntry } from "./ai/memory-provider-presets.js";
interface OpenCodeMemConfig {
    storagePath?: string;
    /**
     * Memory persistence backend. `database` (default) stores content in Turso.
     * `markdown` uses a folder of `.md` files as source of truth; Turso is only
     * a rebuildable semantic-search index.
     */
    memoryBackend?: "database" | "markdown";
    /**
     * Absolute or `~/…` path to the Markdown vault. Required when
     * `memoryBackend` is `"markdown"`. All `.md` files under this path are indexed.
     */
    markdownPath?: string;
    userEmailOverride?: string;
    userNameOverride?: string;
    memory?: {
        defaultScope?: "project" | "all-projects";
    };
    embeddingModel?: string;
    embeddingDimensions?: number;
    embeddingApiUrl?: string;
    embeddingApiKey?: string;
    /** Nomic task prefixes (`search_document:` / `search_query:`). Default true. */
    embeddingUseTaskPrefixes?: boolean;
    /**
     * Local transformers.js pooling strategy. Default `"mean"`.
     * Model presets (bge-m3 → cls, Qwen3-Embedding → last_token) apply when unset.
     */
    embeddingPooling?: "mean" | "cls" | "last_token";
    /**
     * Prefix applied to query-task embeddings. When unset, model presets or
     * `embeddingUseTaskPrefixes` (Nomic) may supply one. Explicit `""` disables.
     */
    embeddingQueryPrefix?: string;
    /**
     * Prefix applied to document-task embeddings. Same resolution rules as
     * `embeddingQueryPrefix`.
     */
    embeddingDocumentPrefix?: string;
    /**
     * Optional dtype for the local ONNX pipeline (e.g. `"q8"`, `"fp32"`).
     * When set, passed to `pipeline({ dtype })` and outranks auto-detection.
     */
    embeddingDtype?: string;
    /**
     * Release the local ONNX pipeline after this many idle milliseconds.
     * `0` (default) keeps it loaded for the process lifetime.
     */
    embeddingIdleTimeoutMs?: number;
    similarityThreshold?: number;
    maxMemories?: number;
    injectProfile?: boolean;
    containerTagPrefix?: string;
    autoCaptureEnabled?: boolean;
    autoCaptureMaxIterations?: number;
    autoCaptureIterationTimeout?: number;
    autoCaptureMaxRetries?: number;
    autoCaptureMaxContextBytes?: number;
    autoCaptureLanguage?: string;
    /**
     * Milliseconds a session must stay idle before its auto-capture summary runs
     * (the execution-terminal event is debounced by this much). Default 10000,
     * clamped to 0..3600000; non-number/non-finite values (and non-numeric
     * strings) fall back to the default, numeric strings are coerced. Raise it
     * when background summaries compete for the same model you use
     * interactively; combine with `autoCaptureIdleResetOnPrompt` so an actively
     * worked session never spends model time on a mid-work summary.
     */
    autoCaptureIdleDelayMs?: number;
    /**
     * When true, an authored prompt in a session that already has a pending
     * auto-capture drops that pending run: the user is back, so the summary is
     * not urgent, and the next execution-terminal event re-arms the idle delay.
     * Nothing is lost — the prompts stay pending and the next capture (or the
     * startup recovery sweep) covers them. Default false (a pending capture
     * fires even when the user returns first).
     */
    autoCaptureIdleResetOnPrompt?: boolean;
    /**
     * When true, auto-capture searches for similar memories before insert and
     * may update or supersede an existing entry instead of always adding.
     * Default false (opt-in).
     */
    updateOnCaptureEnabled?: boolean;
    /** Cosine/hybrid floor for update-on-capture candidates. Default 0.75. */
    updateOnCaptureSimilarityThreshold?: number;
    /** Max similar memories shown to the decision LLM. Default 5. */
    updateOnCaptureMaxCandidates?: number;
    /**
     * Which auto-capture summary channel to try first when both opencode and
     * manual (memoryModel/memoryApiUrl) providers are configured.
     * Default "opencode-first". Use "external-first" for lower latency when the
     * host session API is busy; failed primary channel falls back to the other.
     */
    autoCaptureProviderOrder?: "opencode-first" | "external-first";
    memoryProvider?: AIProviderType;
    /**
     * Extra vendor presets keyed by id. Built-in preset / protocol ids are reserved.
     * Select with `memoryProvider: "<id>"` (key-only when apiUrl/model are set here).
     */
    memoryProviders?: Record<string, MemoryProviderRegistryEntry>;
    memoryModel?: string;
    memoryApiUrl?: string;
    memoryApiKey?: string;
    memoryTemperature?: number | false;
    /**
     * Force chat-completion providers to send `tool_choice: "required"`.
     * Defaults to true when unset. Set to false for models that reject forced
     * tool choice (e.g. some thinking/reasoning modes).
     */
    forceToolChoice?: boolean;
    memoryExtraParams?: Record<string, unknown>;
    opencodeProvider?: string;
    opencodeModel?: string;
    /**
     * Optional reasoning variant for internal LLM calls that use
     * opencodeProvider/opencodeModel (e.g. "xhigh"). Applied whenever set,
     * including with opencodeModel "inherit", so background work can pin a
     * cheaper/faster/higher variant than the interactive session default.
     */
    opencodeVariant?: string;
    /**
     * Timeout in milliseconds for the plugin's internal structured-output LLM
     * calls (auto-capture summaries, profile learning). Profile cleanup keeps
     * its own longer timeout (see `userProfileCleanupTimeoutMs` for the external
     * path). Clamped to 10000..600000; non-number/non-finite values (and
     * non-numeric strings) fall back to the 90000 default. Numeric strings like
     * "180000" are coerced.
     */
    opencodeTimeoutMs?: number;
    aiSessionRetentionDays?: number;
    webServerEnabled?: boolean;
    webServerPort?: number;
    webServerHost?: string;
    webServerAuthPassword?: string;
    webServerAuthUsername?: string;
    webServerApiToken?: string;
    maxVectorsPerShard?: number;
    autoCleanupEnabled?: boolean;
    autoCleanupRetentionDays?: number;
    deduplicationEnabled?: boolean;
    deduplicationSimilarityThreshold?: number;
    userProfileAnalysisInterval?: number;
    userProfileMaxContextBytes?: number;
    userProfileStaleDays?: number;
    userProfileInjectPreferences?: number;
    userProfileInjectPatterns?: number;
    userProfileInjectWorkflows?: number;
    userProfileConfidenceDecayDays?: number;
    userProfileChangelogRetentionCount?: number;
    userProfileEmbeddingThresholdSameCat?: number;
    userProfileEmbeddingThresholdSameCatWeak?: number;
    userProfileEmbeddingThresholdCrossCat?: number;
    userProfileEmbeddingThresholdCrossCatWeak?: number;
    userProfileCentroidDriftThreshold?: number;
    userProfileEmbeddingMinDescriptionLength?: number;
    userProfileMinEvidenceForRetention?: number;
    userProfileAutoCleanupEnabled?: boolean;
    userProfileAutoCleanupInterval?: number;
    /**
     * Abort deadline (ms) for external/manual-API profile cleanup. Default 60000,
     * clamped to 10000..600000. OpenCode-session cleanup keeps its own longer
     * timeout. The Node HTTP idle timeout is derived above this value.
     */
    userProfileCleanupTimeoutMs?: number;
    userProfileValidationEnabled?: boolean;
    showAutoCaptureToasts?: boolean;
    showUserProfileToasts?: boolean;
    showErrorToasts?: boolean;
    /**
     * Hex encryption key for local DB at rest (32 or 64 hex chars), or a secret
     * ref (`env://`, `file://`). Prefer file:// / env:// — never commit keys.
     * When `databaseEncryptionEnabled` is true and this is unset, the plugin
     * auto-creates `~/.config/opencode/opencode-mem-db.key` (chmod 600).
     */
    databaseEncryptionKey?: string;
    /** Opt-in local DB encryption at rest (AES-256-GCM by default). */
    databaseEncryptionEnabled?: boolean;
    /** Cipher for @tursodatabase/database encryption (default aes256gcm). */
    databaseEncryptionCipher?: "aes128gcm" | "aes256gcm" | "aegis256" | "aegis256x2" | "aegis128l" | "aegis128x2" | "aegis128x4";
    /** Automatically clear OpenCode's cached plugin install when a newer npm latest is available. */
    autoUpdate?: boolean;
    /**
     * Self-heal a store whose Turso WAL index is stale (a leftover `-tshm`/`-shm`,
     * often after a foreign writer or beside a 0-byte `-wal`): verify a copy of
     * the main `.db`, move the *index* sidecars to `<storagePath>/recovery/`, then
     * retry once. A non-empty `-wal` is left in place so the engine can rebuild
     * its index from it. Recovery is serialised across processes with
     * `<storagePath>/recovery/<dbstem>.lock`. Default true.
     */
    tursoAutoHeal?: boolean;
    /**
     * Open with Turso's experimental `multiprocess_wal` (Unix). Set false for
     * single-owner mode, so a foreign process fails loudly with "database is
     * locked" instead of writing into a divergent WAL. Default true.
     */
    tursoMultiprocessWal?: boolean;
    compaction?: {
        enabled?: boolean;
        memoryLimit?: number;
    };
    chatMessage?: {
        enabled?: boolean;
        maxMemories?: number;
        excludeCurrentSession?: boolean;
        maxAgeDays?: number;
        /**
         * How auto-injected memories are selected.
         * - relevant: vector search against the current user prompt (default)
         * - both: relevant first, then fill remaining slots with newest-N
         * Context always refreshes on each authored turn (issue #460).
         */
        recall?: "relevant" | "both";
        /**
         * Scope for auto-recall search/list. "default" follows memory.defaultScope.
         */
        recallScope?: "project" | "all-projects" | "default";
        /** Optional override of top-level similarityThreshold for relevant recall. */
        similarityThreshold?: number;
        filterInjectedPrompts?: boolean;
        injectionMarkers?: string[];
        /**
         * Capture "user" prompts from orchestrator child sessions (sessions with
         * a parentID, e.g. OpenCode task/subagent). Default false: those prompts
         * are written by the parent agent, not the human, and would train
         * auto-capture / profile learning on the orchestrator's style.
         */
        captureChildSessions?: boolean;
    };
    /**
     * Opt-in background memory consolidation ("dreaming"): merge near-duplicate
     * memories via the configured LLM and soft-delete superseded rows into trash.
     * `enabled` controls only the scheduled background pass; the web UI / API
     * manual trigger still runs when false.
     */
    dreaming?: {
        enabled?: boolean;
        intervalHours?: number;
        maxGroupsPerRun?: number;
        trashRetentionDays?: number;
        /**
         * Similarity floor for related (not only near-duplicate) dreaming groups.
         * Default 0.75. Independent of deduplicationSimilarityThreshold.
         */
        relatedThreshold?: number;
        /**
         * Allow grouping across project container tags. Also effective when
         * memory.defaultScope is "all-projects". User-scope stays separate.
         */
        crossProject?: boolean;
    };
}
export type EmbeddingPooling = "mean" | "cls" | "last_token";
export type EmbeddingModelPreset = {
    pooling: EmbeddingPooling;
    /**
     * When present (including `""`), used as the default query/document prefix
     * when the corresponding config key is unset. Omitting both uses Nomic
     * prefixes when `embeddingUseTaskPrefixes` is true (nomic models).
     */
    queryPrefix?: string;
    documentPrefix?: string;
};
/**
 * Known local embedding model presets (substring match on `embeddingModel`).
 * Explicit config keys always win over these defaults.
 */
export declare function getEmbeddingModelPreset(model: string): EmbeddingModelPreset | undefined;
export declare function normalizeEmbeddingPooling(value: unknown): EmbeddingPooling;
/** Dtypes accepted by transformers.js `pipeline({ dtype })`. */
export declare const LOCAL_ONNX_DTYPES: readonly ["auto", "fp32", "fp16", "q8", "int8", "uint8", "q4", "bnb4", "q4f16", "q2", "q2f16", "q1", "q1f16"];
export type LocalOnnxDtype = (typeof LOCAL_ONNX_DTYPES)[number];
export declare function normalizeEmbeddingDtype(value: unknown): LocalOnnxDtype | undefined;
export declare function normalizeEmbeddingIdleTimeoutMs(value: number): number;
export declare function normalizeAutoCaptureMaxContextBytes(value: number): number;
export type AutoCaptureProviderOrder = "opencode-first" | "external-first";
/** Invalid / unset values fall back to the historical default (opencode-first). */
export declare function normalizeAutoCaptureProviderOrder(value: unknown): AutoCaptureProviderOrder;
export declare function normalizeAutoCleanupRetentionDays(value: number): number;
export declare const OPENCODE_TIMEOUT_MS_MIN = 10000;
export declare const OPENCODE_TIMEOUT_MS_MAX = 600000;
export declare const OPENCODE_TIMEOUT_MS_DEFAULT = 90000;
/**
 * Structured-output prompt timeout: non-number/non-finite values fall back to
 * the default (numeric strings are coerced first), otherwise the value is
 * clamped to [OPENCODE_TIMEOUT_MS_MIN, OPENCODE_TIMEOUT_MS_MAX].
 */
export declare function normalizeOpencodeTimeoutMs(value: unknown): number;
export declare const USER_PROFILE_CLEANUP_TIMEOUT_MS_MIN = 10000;
export declare const USER_PROFILE_CLEANUP_TIMEOUT_MS_MAX = 600000;
export declare const USER_PROFILE_CLEANUP_TIMEOUT_MS_DEFAULT = 60000;
/**
 * External profile-cleanup abort deadline: non-number/non-finite values fall
 * back to the default (numeric strings are coerced first), otherwise clamped
 * to [USER_PROFILE_CLEANUP_TIMEOUT_MS_MIN, USER_PROFILE_CLEANUP_TIMEOUT_MS_MAX].
 */
export declare function normalizeUserProfileCleanupTimeoutMs(value: unknown): number;
export declare const AUTO_CAPTURE_IDLE_DELAY_MS_MIN = 0;
export declare const AUTO_CAPTURE_IDLE_DELAY_MS_MAX = 3600000;
export declare const AUTO_CAPTURE_IDLE_DELAY_MS_DEFAULT = 10000;
/**
 * Idle debounce before a session's auto-capture summary runs: non-number/
 * non-finite values fall back to the historical 10000 default (numeric strings
 * are coerced first), otherwise the value is clamped to
 * [AUTO_CAPTURE_IDLE_DELAY_MS_MIN, AUTO_CAPTURE_IDLE_DELAY_MS_MAX]. `0`
 * schedules the capture immediately after the execution-terminal event.
 */
export declare function normalizeAutoCaptureIdleDelayMs(value: unknown): number;
/**
 * Margin added to the configured structured-output timeout for the outer
 * safety-net races around generateStructuredOutput calls: the inner, more
 * informative provider timeout always fires first.
 */
export declare const OPENCODE_TIMEOUT_OUTER_MARGIN_MS = 30000;
/**
 * Outer safety-net timeout wrapping one structured-output call, derived from
 * the configured timeout plus a fixed margin.
 */
export declare function outerStructuredOutputTimeoutMs(configured: number | undefined): number;
export declare function normalizeChatMessageRecall(value: unknown): "relevant" | "both";
export declare function normalizeChatMessageRecallScope(value: unknown): "project" | "all-projects" | "default";
export declare function normalizeDreamingIntervalHours(value: unknown): number;
export declare function normalizeDreamingMaxGroupsPerRun(value: unknown): number;
export declare function normalizeDreamingTrashRetentionDays(value: unknown): number;
export declare function normalizeSimilarityUnitInterval(value: unknown, fallback: number): number;
export declare function normalizeUpdateOnCaptureMaxCandidates(value: unknown): number;
export declare function normalizeDreamingRelatedThreshold(value: unknown): number;
/**
 * User-supplied markers extend the built-in set rather than replacing it, so
 * adding one marker cannot silently disable protection against all the others.
 */
export declare function normalizeInjectionMarkers(value: string[] | undefined): string[];
declare function buildConfig(fileConfig: OpenCodeMemConfig): {
    storagePath: string;
    memoryBackend: "database" | "markdown";
    markdownPath: string | undefined;
    userEmailOverride: string | undefined;
    userNameOverride: string | undefined;
    embeddingModel: string;
    embeddingDimensions: number;
    embeddingUseTaskPrefixes: boolean;
    embeddingPooling: EmbeddingPooling;
    embeddingQueryPrefix: string | undefined;
    embeddingDocumentPrefix: string | undefined;
    embeddingDtype: "auto" | "fp32" | "fp16" | "q8" | "int8" | "uint8" | "q4" | "bnb4" | "q4f16" | "q2" | "q2f16" | "q1" | "q1f16" | undefined;
    embeddingIdleTimeoutMs: number;
    embeddingApiUrl: string | undefined;
    embeddingApiKey: string | undefined;
    similarityThreshold: number;
    maxMemories: number;
    injectProfile: boolean;
    containerTagPrefix: string;
    autoCaptureEnabled: boolean;
    autoCaptureMaxIterations: number;
    autoCaptureIterationTimeout: number;
    autoCaptureMaxRetries: number;
    autoCaptureMaxContextBytes: number;
    autoCaptureLanguage: string | undefined;
    autoCaptureIdleDelayMs: number;
    autoCaptureIdleResetOnPrompt: boolean;
    autoCaptureProviderOrder: AutoCaptureProviderOrder;
    updateOnCaptureEnabled: boolean;
    updateOnCaptureSimilarityThreshold: number;
    updateOnCaptureMaxCandidates: number;
    memoryProvider: AIProviderType;
    memoryProviders: Record<string, MemoryProviderRegistryEntry>;
    memoryModel: string | undefined;
    memoryApiUrl: string | undefined;
    memoryApiKey: string | undefined;
    memoryTemperature: number | false | undefined;
    forceToolChoice: boolean | undefined;
    memoryExtraParams: Record<string, unknown> | undefined;
    opencodeProvider: string | undefined;
    opencodeModel: string | undefined;
    opencodeVariant: string | undefined;
    opencodeTimeoutMs: number;
    autoCaptureProviderStatus: AutoCaptureProviderStatus;
    aiSessionRetentionDays: number;
    webServerEnabled: boolean;
    webServerPort: number;
    webServerHost: string;
    webServerAuthPassword: string | undefined;
    webServerAuthUsername: string | undefined;
    webServerApiToken: string | undefined;
    maxVectorsPerShard: number;
    autoCleanupEnabled: boolean;
    autoCleanupRetentionDays: number;
    deduplicationEnabled: boolean;
    deduplicationSimilarityThreshold: number;
    userProfileAnalysisInterval: number;
    userProfileMaxContextBytes: number;
    userProfileInjectPreferences: number;
    userProfileInjectPatterns: number;
    userProfileInjectWorkflows: number;
    userProfileConfidenceDecayDays: number;
    userProfileChangelogRetentionCount: number;
    userProfileEmbeddingThresholdSameCat: number;
    userProfileEmbeddingThresholdSameCatWeak: number;
    userProfileEmbeddingThresholdCrossCat: number;
    userProfileEmbeddingThresholdCrossCatWeak: number;
    userProfileCentroidDriftThreshold: number;
    userProfileEmbeddingMinDescriptionLength: number;
    userProfileMinEvidenceForRetention: number;
    userProfileAutoCleanupEnabled: boolean;
    userProfileAutoCleanupInterval: number;
    userProfileCleanupTimeoutMs: number;
    userProfileValidationEnabled: boolean;
    userProfileStaleDays: number;
    showAutoCaptureToasts: boolean;
    showUserProfileToasts: boolean;
    showErrorToasts: boolean;
    databaseEncryptionEnabled: boolean;
    databaseEncryptionKey: string | undefined;
    databaseEncryptionCipher: "aes128gcm" | "aes256gcm" | "aegis256" | "aegis256x2" | "aegis128l" | "aegis128x2" | "aegis128x4";
    autoUpdate: boolean;
    tursoAutoHeal: boolean;
    tursoMultiprocessWal: boolean;
    memory: {
        defaultScope: "project" | "all-projects" | undefined;
    };
    compaction: {
        enabled: boolean | undefined;
        memoryLimit: number | undefined;
    };
    chatMessage: {
        enabled: boolean | undefined;
        maxMemories: number | undefined;
        excludeCurrentSession: boolean | undefined;
        maxAgeDays: number | undefined;
        recall: "relevant" | "both";
        recallScope: "project" | "all-projects" | "default";
        similarityThreshold: number | undefined;
        filterInjectedPrompts: boolean | undefined;
        injectionMarkers: string[];
        captureChildSessions: boolean | undefined;
    };
    dreaming: {
        enabled: boolean | undefined;
        intervalHours: number;
        maxGroupsPerRun: number;
        trashRetentionDays: number;
        relatedThreshold: number;
        crossProject: boolean | undefined;
    };
};
export declare let CONFIG: {
    storagePath: string;
    memoryBackend: "database" | "markdown";
    markdownPath: string | undefined;
    userEmailOverride: string | undefined;
    userNameOverride: string | undefined;
    embeddingModel: string;
    embeddingDimensions: number;
    embeddingUseTaskPrefixes: boolean;
    embeddingPooling: EmbeddingPooling;
    embeddingQueryPrefix: string | undefined;
    embeddingDocumentPrefix: string | undefined;
    embeddingDtype: "auto" | "fp32" | "fp16" | "q8" | "int8" | "uint8" | "q4" | "bnb4" | "q4f16" | "q2" | "q2f16" | "q1" | "q1f16" | undefined;
    embeddingIdleTimeoutMs: number;
    embeddingApiUrl: string | undefined;
    embeddingApiKey: string | undefined;
    similarityThreshold: number;
    maxMemories: number;
    injectProfile: boolean;
    containerTagPrefix: string;
    autoCaptureEnabled: boolean;
    autoCaptureMaxIterations: number;
    autoCaptureIterationTimeout: number;
    autoCaptureMaxRetries: number;
    autoCaptureMaxContextBytes: number;
    autoCaptureLanguage: string | undefined;
    autoCaptureIdleDelayMs: number;
    autoCaptureIdleResetOnPrompt: boolean;
    autoCaptureProviderOrder: AutoCaptureProviderOrder;
    updateOnCaptureEnabled: boolean;
    updateOnCaptureSimilarityThreshold: number;
    updateOnCaptureMaxCandidates: number;
    memoryProvider: AIProviderType;
    memoryProviders: Record<string, MemoryProviderRegistryEntry>;
    memoryModel: string | undefined;
    memoryApiUrl: string | undefined;
    memoryApiKey: string | undefined;
    memoryTemperature: number | false | undefined;
    forceToolChoice: boolean | undefined;
    memoryExtraParams: Record<string, unknown> | undefined;
    opencodeProvider: string | undefined;
    opencodeModel: string | undefined;
    opencodeVariant: string | undefined;
    opencodeTimeoutMs: number;
    autoCaptureProviderStatus: AutoCaptureProviderStatus;
    aiSessionRetentionDays: number;
    webServerEnabled: boolean;
    webServerPort: number;
    webServerHost: string;
    webServerAuthPassword: string | undefined;
    webServerAuthUsername: string | undefined;
    webServerApiToken: string | undefined;
    maxVectorsPerShard: number;
    autoCleanupEnabled: boolean;
    autoCleanupRetentionDays: number;
    deduplicationEnabled: boolean;
    deduplicationSimilarityThreshold: number;
    userProfileAnalysisInterval: number;
    userProfileMaxContextBytes: number;
    userProfileInjectPreferences: number;
    userProfileInjectPatterns: number;
    userProfileInjectWorkflows: number;
    userProfileConfidenceDecayDays: number;
    userProfileChangelogRetentionCount: number;
    userProfileEmbeddingThresholdSameCat: number;
    userProfileEmbeddingThresholdSameCatWeak: number;
    userProfileEmbeddingThresholdCrossCat: number;
    userProfileEmbeddingThresholdCrossCatWeak: number;
    userProfileCentroidDriftThreshold: number;
    userProfileEmbeddingMinDescriptionLength: number;
    userProfileMinEvidenceForRetention: number;
    userProfileAutoCleanupEnabled: boolean;
    userProfileAutoCleanupInterval: number;
    userProfileCleanupTimeoutMs: number;
    userProfileValidationEnabled: boolean;
    userProfileStaleDays: number;
    showAutoCaptureToasts: boolean;
    showUserProfileToasts: boolean;
    showErrorToasts: boolean;
    databaseEncryptionEnabled: boolean;
    databaseEncryptionKey: string | undefined;
    databaseEncryptionCipher: "aes128gcm" | "aes256gcm" | "aegis256" | "aegis256x2" | "aegis128l" | "aegis128x2" | "aegis128x4";
    autoUpdate: boolean;
    tursoAutoHeal: boolean;
    tursoMultiprocessWal: boolean;
    memory: {
        defaultScope: "project" | "all-projects" | undefined;
    };
    compaction: {
        enabled: boolean | undefined;
        memoryLimit: number | undefined;
    };
    chatMessage: {
        enabled: boolean | undefined;
        maxMemories: number | undefined;
        excludeCurrentSession: boolean | undefined;
        maxAgeDays: number | undefined;
        recall: "relevant" | "both";
        recallScope: "project" | "all-projects" | "default";
        similarityThreshold: number | undefined;
        filterInjectedPrompts: boolean | undefined;
        injectionMarkers: string[];
        captureChildSessions: boolean | undefined;
    };
    dreaming: {
        enabled: boolean | undefined;
        intervalHours: number;
        maxGroupsPerRun: number;
        trashRetentionDays: number;
        relatedThreshold: number;
        crossProject: boolean | undefined;
    };
};
type RuntimeConfig = ReturnType<typeof buildConfig>;
interface AutoCaptureProviderRuntimeConfig {
    opencodeProvider?: string;
    opencodeModel?: string;
    memoryProvider?: string;
    memoryModel?: string;
    memoryApiUrl?: string;
    memoryApiKey?: string;
}
export type AutoCaptureProviderStatus = {
    ready: true;
    mode: "opencode" | "manual";
    issues: [];
} | {
    ready: false;
    issues: string[];
};
export { isPlaceholderApiKey };
export declare function getAutoCaptureProviderStatus(config: AutoCaptureProviderRuntimeConfig): AutoCaptureProviderStatus;
export declare function hasAutoCaptureProviderConfig(config?: RuntimeConfig): boolean;
export declare function initConfig(directory: string, options?: {
    onlyIfChanged?: boolean;
}): void;
export declare function isConfigured(): boolean;
/**
 * Config file that owns a model override written from the web UI: a project
 * config that already sets opencodeProvider/opencodeModel wins (that is where
 * the running value comes from), then the first existing global file, then a
 * new global .jsonc.
 */
export declare function resolveModelConfigPath(projectDirectory?: string): string;
//# sourceMappingURL=config.d.ts.map