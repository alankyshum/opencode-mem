/**
 * Parent-side handle for the local-ONNX embedding subprocess (#518).
 *
 * Spawns a Node (preferred) or Bun child that runs `embedding-worker` so
 * `onnxruntime-node` never loads in the OpenCode/Bun host. Dispose uses
 * SIGKILL so ORT's NAPI finalizer cannot crash the host on Windows.
 */
export type EmbeddingSubprocessWarmup = {
    model: string;
    cacheDir: string;
    pooling: string;
    dtype?: string;
};
type PluginImportMeta = ImportMeta & {
    path?: string;
    dirname?: string;
    dir?: string;
};
/** PATH plus well-known install locations (OpenCode sandboxes often omit PATH entries). */
export declare function resolveRuntimeCandidates(cmd: "node" | "bun"): string[];
export type EmbeddingWorkerRuntime = {
    /** Executable to spawn (node, bun, or a bun --compile host such as opencode.exe). */
    command: string;
    /** Extra argv before the worker script path. */
    args: string[];
    /** Extra env for the child (merged over process.env). */
    env: Record<string, string>;
};
/**
 * Prefer Node so ORT runs outside Bun's NAPI host (#518). Fall back to a Bun
 * *subprocess* (still isolated from the OpenCode host) when Node is missing —
 * a child segfault kills only the worker, not `opencode serve`.
 *
 * When only a Bun `--compile` host is available (typical OpenCode standalone
 * install with no Node/Bun on PATH), re-exec `process.execPath` with
 * `BUN_BE_BUN=1` so the child acts as the Bun CLI and can run our worker
 * script (Bun ≥ 1.2.16; OpenCode 2.3.x ships Bun 1.4.x).
 */
export declare function resolveEmbeddingWorkerRuntime(): EmbeddingWorkerRuntime | null;
/** Directories that may contain the sibling embedding-worker script. */
export declare function collectEmbeddingWorkerDirs(meta?: PluginImportMeta): string[];
export declare function resolveEmbeddingWorkerScript(meta?: PluginImportMeta): string;
/** Package root that owns `node_modules` next to the built worker. */
export declare function resolveEmbeddingWorkerPackageRoot(scriptPath: string): string | undefined;
/** True when local ONNX must not load in the host process. */
export declare function shouldUseEmbeddingSubprocess(): boolean;
export type EmbeddingSubprocessClientOptions = {
    /** Override worker script path (tests). */
    scriptPath?: string;
    /** Override resolved runtime (tests). */
    runtime?: EmbeddingWorkerRuntime;
    /** Per-request timeout (warmup/embed). */
    requestTimeoutMs?: number;
};
export declare class EmbeddingSubprocessClient {
    private child;
    private pending;
    private nextId;
    private startPromise;
    private modelReady;
    private readonly scriptPath?;
    private readonly runtimeOverride?;
    private readonly requestTimeoutMs;
    constructor(options?: EmbeddingSubprocessClientOptions);
    /** True after a successful warmup against the current child. */
    get isReady(): boolean;
    ensureStarted(): Promise<void>;
    private spawnChild;
    private request;
    warmup(options: EmbeddingSubprocessWarmup): Promise<void>;
    embed(text: string, pooling: string): Promise<Float32Array>;
    /**
     * Kill the child hard. Do not await a graceful ORT dispose in-process — that
     * is what segfaults Bun on Windows (#518).
     */
    dispose(reason?: string): void;
}
export {};
//# sourceMappingURL=embedding-subprocess.d.ts.map