import { afterEach, describe, expect, it } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanupTursoTestDirectory } from "../storage/turso-test-utils.js";
import { parseSince } from "../../src/shared/since.js";

describe("since filtering", () => {
  let baseDir = "";

  afterEach(async () => {
    if (baseDir) await cleanupTursoTestDirectory(baseDir);
  });

  it("parses ISO timestamps and relative ages", () => {
    expect(parseSince("2026-01-02T03:04:05.000Z")).toBe(Date.parse("2026-01-02T03:04:05.000Z"));
    expect(parseSince("7d", 10 * 86_400_000)).toBe(3 * 86_400_000);
    expect(() => parseSince("not-a-time")).toThrow("Invalid since value");
  });

  it("filters in SQL and skips old inactive shards", async () => {
    baseDir = mkdtempSync(join(tmpdir(), "since-efficiency-"));
    const { CONFIG } = await import("../../src/config.js");
    CONFIG.storagePath = baseDir;
    const { ensureTursoReady } = await import("../../src/storage/turso/ready.js");
    await ensureTursoReady();
    const { tursoConnectionManager } =
      await import("../../src/storage/turso/connection-manager.js");
    const { tursoShardManager } = await import("../../src/storage/turso/shard-manager.js");
    const { tursoVectorSearch } = await import("../../src/storage/turso/vector-search.js");
    const { handleListMemories } = await import("../../src/server/api-handlers.js");

    const hash = "a1b2c3d4e5f67890";
    const tag = `opencode_project_${hash}`;
    const vector = new Float32Array(CONFIG.embeddingDimensions);
    vector[0] = 1;
    const now = Date.now();

    const oldShard = await tursoShardManager.createShard("project", hash, 0);
    const oldDb = await tursoConnectionManager.getConnection(oldShard.dbPath);
    await tursoVectorSearch.insertVector(oldDb, {
      id: "old",
      content: "old memory",
      vector,
      containerTag: tag,
      createdAt: now - 10 * 86_400_000,
      updatedAt: now - 10 * 86_400_000,
    });
    const oldInfo = await tursoShardManager.getShardById(oldShard.id);
    expect(oldInfo).not.toBeNull();
    const metadataDb = await tursoConnectionManager.getConnection(join(baseDir, "metadata.db"));
    await metadataDb.run("UPDATE shards SET is_active = 0, last_memory_at = ? WHERE id = ?", [
      now - 10 * 86_400_000,
      oldShard.id,
    ]);
    tursoShardManager.reset();

    const recentShard = await tursoShardManager.createShard("project", hash, 1);
    const recentDb = await tursoConnectionManager.getConnection(recentShard.dbPath);
    await tursoVectorSearch.insertVector(recentDb, {
      id: "recent",
      content: "recent memory",
      vector,
      containerTag: tag,
      createdAt: now,
      updatedAt: now,
    });

    const result = await handleListMemories(tag, 1, 20, false, now - 86_400_000);
    expect(result.success).toBe(true);
    expect(result.data?.items.map((item) => item.id)).toEqual(["recent"]);
    expect(result.data?.shardsRead).toBe(1);
  });
});
