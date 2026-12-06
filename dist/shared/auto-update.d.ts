import type { MemPluginInput } from "../host/mem-host.js";
type UpdateResult = {
    updated: true;
    name: string;
    current: string;
    latest: string;
} | {
    updated: false;
    error: "remove_failed";
    name: string;
    current: string;
    latest: string;
} | {
    updated: false;
    skippedMajor: true;
    name: string;
    current: string;
    latest: string;
} | {
    updated: false;
};
export declare function startAutoUpdate(ctx: MemPluginInput, enabled: boolean): void;
export type AutoUpdateDeps = {
    findPackageDir?: (name: string) => Promise<string | undefined>;
    fetchLatestVersion?: (name: string, signal: AbortSignal) => Promise<string | undefined>;
    updateRemoveDir?: (packageDir: string, name: string) => Promise<string | undefined>;
    removeDir?: (path: string) => Promise<void>;
};
export declare function checkAutoUpdate(signal: AbortSignal, deps?: AutoUpdateDeps): Promise<UpdateResult>;
export declare function updateRemoveDir(packageDir: string, name: string): Promise<string | undefined>;
export declare function isAutoUpdatableSpec(spec: string): boolean;
export declare function isVersionNewer(latest: string, current: string): boolean;
/** True when both versions share the same major (2.44.0 and 2.45.0, not 2.x and 3.0). */
export declare function isSameMajor(latest: string, current: string): boolean;
export {};
//# sourceMappingURL=auto-update.d.ts.map