/**
 * JSON-line IPC between the embedding parent and the local-ONNX subprocess.
 *
 * On Windows, loading `onnxruntime-node` inside the OpenCode/Bun host segfaults
 * (#518 / oven-sh/bun#28008). The parent keeps the protocol; the child alone
 * loads transformers + ORT and is SIGKILL'd on dispose so NAPI finalizers
 * never run in the host address space.
 */
export function parseWorkerResponse(line) {
    const parsed = JSON.parse(line);
    if (typeof parsed?.id !== "number" || typeof parsed?.ok !== "boolean") {
        throw new Error(`embedding-worker: invalid response: ${line.slice(0, 200)}`);
    }
    return parsed;
}
