import { OpenAIChatCompletionProvider } from "./openai-chat-completion.js";
import type { ProviderConfig } from "./base-provider.js";
import type { AISessionManager } from "../session/ai-session-manager.js";
import type { AIProviderType } from "../session/session-types.js";
/**
 * OpenAI Chat Completions provider configured from a memory preset id
 * (built-in or user `memoryProviders` registry entry).
 */
export declare class PresetOpenAIChatProvider extends OpenAIChatCompletionProvider {
    private readonly presetId;
    constructor(presetId: string, config: ProviderConfig, aiSessionManager: AISessionManager);
    getProviderName(): string;
    protected sessionProviderTag(): AIProviderType;
    resolveEndpoint(): string;
    resolveModel(): string;
}
//# sourceMappingURL=preset-openai-chat.d.ts.map