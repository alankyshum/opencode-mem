export type ModelOverride = {
    providerID: string;
    modelID: string;
};
/** Provider/model ids as the host reports them; slashes appear in ids like "auto/glm-5.3-flash". */
export declare const MODEL_ID_PATTERN: RegExp;
/**
 * Rewrites only the opencodeProvider/opencodeModel values in place so comments
 * and layout survive. Missing keys are appended to the root object.
 * The caller must validate the result before writing it to disk.
 */
export declare function applyModelOverride(content: string, override: ModelOverride): string;
/**
 * Writes the override to `targetPath` via tmp + rename. The rewritten content
 * must still parse as JSONC and carry the requested values, otherwise nothing
 * is written and the original file stays untouched.
 */
export declare function writeModelOverride(targetPath: string, override: ModelOverride): void;
//# sourceMappingURL=model-config-writer.d.ts.map