import { OpenAIChatCompletionProvider } from "./openai-chat-completion.js";
import { resolveMemoryProviderPresetDefaults } from "../memory-provider-presets.js";
/**
 * OpenAI Chat Completions provider configured from a memory preset id
 * (built-in or user `memoryProviders` registry entry).
 */
export class PresetOpenAIChatProvider extends OpenAIChatCompletionProvider {
    presetId;
    constructor(presetId, config, aiSessionManager) {
        super(config, aiSessionManager);
        this.presetId = presetId;
    }
    getProviderName() {
        return this.presetId;
    }
    sessionProviderTag() {
        return this.presetId;
    }
    resolveEndpoint() {
        const base = (this.config.apiUrl || "").trim().replace(/\/+$/, "");
        if (base)
            return base;
        const defaults = resolveMemoryProviderPresetDefaults(this.presetId);
        if (!defaults?.apiUrl) {
            throw new Error(`Memory provider "${this.presetId}" has no apiUrl default`);
        }
        return defaults.apiUrl;
    }
    resolveModel() {
        const model = (this.config.model || "").trim();
        const defaults = resolveMemoryProviderPresetDefaults(this.presetId);
        if (!defaults) {
            throw new Error(`Memory provider "${this.presetId}" is not registered`);
        }
        if (!model)
            return defaults.model;
        if (defaults.requiresNamespacedModel && !model.includes("/")) {
            const label = defaults.label ?? this.presetId;
            throw new Error(`${label} requires a namespaced memoryModel (e.g. "orcarouter/auto", "openai/gpt-5.5", "deepseek/deepseek-v4-flash"). Got: ${model}`);
        }
        return model;
    }
}
