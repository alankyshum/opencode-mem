export declare const TRANSFORMERS_PACKAGE: string;
/** Non-literal specifier so plugin bundlers do not eagerly traverse transformers. */
export declare function getTransformersPackageSpecifier(): string;
/** Pick the Node CJS entry from a transformers package.json. */
export declare function cjsEntryFromPackageJson(pkgJsonPath: string): string;
/**
 * Resolve Bun's install layout when Node createRequire cannot see the package.
 */
export declare function resolveWithBun(specifier: string, fromPath: string): string | null;
export declare function resolveTransformersCjsEntry(options: {
    requireFn: NodeRequire;
    startPaths?: Array<string | undefined | null>;
    specifier?: string;
}): string;
/** Test helper: expose path→fileURL conversion for Bun resolve roots. */
export declare function toFileUrlIfNeeded(path: string): string;
//# sourceMappingURL=transformers-resolve.d.ts.map