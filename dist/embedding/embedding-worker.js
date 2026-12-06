/**
 * Local-ONNX embedding worker process.
 *
 * Run with `OPENCODE_MEM_EMBEDDING_WORKER=1` (or as `import.meta.main`). Loads
 * `@huggingface/transformers` / `onnxruntime-node` only in this address space.
 * The parent SIGKILLs us on shutdown so ORT's NAPI finalizer never runs in the
 * OpenCode/Bun host (#518).
 */
import { createInterface } from "node:readline";
import { join } from "node:path";
import { prepareOnnxruntimeForTransformers, formatOnnxruntimeInitError, } from "./onnxruntime-resolve.js";
import { createRuntimeRequire } from "../shared/runtime-require.js";
import { getTransformersPackageSpecifier, resolveTransformersCjsEntry, } from "./transformers-resolve.js";
const requireFromHere = createRuntimeRequire(import.meta);
let pipe = null;
function send(response) {
    process.stdout.write(`${JSON.stringify(response)}\n`);
}
// Keep stdout reserved for JSON-line IPC; route casual logs to stderr.
console.log = (...args) => {
    process.stderr.write(`${args.map(String).join(" ")}\n`);
};
console.info = console.log;
console.debug = console.log;
async function loadPipeline(model, cacheDir, dtype) {
    const transformersSpecifier = getTransformersPackageSpecifier();
    const meta = import.meta;
    const transformersEntry = resolveTransformersCjsEntry({
        requireFn: requireFromHere,
        specifier: transformersSpecifier,
        startPaths: [meta.url, meta.path, meta.dirname, meta.dir, process.cwd()],
    });
    prepareOnnxruntimeForTransformers();
    const mod = requireFromHere(transformersEntry);
    mod.env.allowLocalModels = true;
    mod.env.allowRemoteModels = true;
    mod.env.cacheDir = cacheDir;
    try {
        mod.env.backends.onnx.wasm.numThreads = 1;
    }
    catch {
        // Optional; wasm settings may be absent under the node ORT backend.
    }
    // Parent resolves dtype (config / cache probe) before spawn.
    const created = await mod.pipeline("feature-extraction", model, {
        ...(dtype ? { dtype: dtype } : {}),
    });
    return created;
}
async function handle(request) {
    try {
        switch (request.type) {
            case "warmup": {
                if (pipe?.dispose) {
                    try {
                        await pipe.dispose();
                    }
                    catch {
                        // Replace the previous pipeline even if dispose fails.
                    }
                }
                pipe = await loadPipeline(request.model, request.cacheDir || join(process.cwd(), ".cache"), request.dtype);
                send({ id: request.id, ok: true });
                return;
            }
            case "embed": {
                if (!pipe) {
                    send({ id: request.id, ok: false, error: "embedding-worker: not warmed up" });
                    return;
                }
                const output = await pipe(request.text, {
                    pooling: request.pooling,
                    normalize: true,
                });
                send({ id: request.id, ok: true, vector: Array.from(output.data) });
                return;
            }
            case "dispose": {
                const current = pipe;
                pipe = null;
                if (current?.dispose) {
                    try {
                        await current.dispose();
                    }
                    catch {
                        // Parent will SIGKILL us; best-effort dispose only.
                    }
                }
                send({ id: request.id, ok: true });
                return;
            }
            default: {
                const unknown = request;
                send({
                    id: typeof unknown.id === "number" ? unknown.id : -1,
                    ok: false,
                    error: "embedding-worker: unknown request type",
                });
            }
        }
    }
    catch (error) {
        const rewritten = formatOnnxruntimeInitError(error);
        send({
            id: request.id,
            ok: false,
            error: rewritten.message,
        });
    }
}
export async function runEmbeddingWorker() {
    const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
    for await (const line of rl) {
        const trimmed = line.trim();
        if (!trimmed)
            continue;
        let request;
        try {
            request = JSON.parse(trimmed);
        }
        catch (error) {
            send({
                id: -1,
                ok: false,
                error: `embedding-worker: invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
            });
            continue;
        }
        await handle(request);
    }
}
const isWorkerMain = process.env.OPENCODE_MEM_EMBEDDING_WORKER === "1" ||
    (typeof import.meta !== "undefined" &&
        Boolean(import.meta.main));
if (isWorkerMain) {
    void runEmbeddingWorker().catch((error) => {
        send({
            id: -1,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
        });
        process.exitCode = 1;
    });
}
