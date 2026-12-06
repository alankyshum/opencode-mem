import { afterEach, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { connect } from "@tursodatabase/database";
import { cleanupTursoTestDirectory } from "./turso-test-utils.js";
import {
  applySchemaMigrations,
  METADATA_DB_MIGRATIONS,
  USER_PROMPTS_MIGRATIONS,
} from "../../src/storage/turso/schema-migrations.js";
import { TursoDb } from "../../src/storage/turso/turso-db.js";

describe("schema migrations", () => {
  let baseDir: string;

  afterEach(async () => {
    await cleanupTursoTestDirectory(baseDir);
  });

  it("applies user_version migrations idempotently", async () => {
    baseDir = mkdtempSync(join(tmpdir(), "schema-mig-"));
    const dbPath = join(baseDir, "user-prompts.db");
    const native = await connect(dbPath);
    const db = new TursoDb(native);

    await applySchemaMigrations(db, USER_PROMPTS_MIGRATIONS.slice(0, 1), { dbPath, label: "v1" });
    await db.run(
      "INSERT INTO user_prompts (id, session_id, message_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
      ["existing", "session", "message", "Existing request", 1]
    );
    const version = await applySchemaMigrations(db, USER_PROMPTS_MIGRATIONS, {
      dbPath,
      label: "test",
    });
    expect(version).toBe(3);

    const again = await applySchemaMigrations(db, USER_PROMPTS_MIGRATIONS, {
      dbPath,
      label: "test",
    });
    expect(again).toBe(3);

    const row = await db.get<{ user_version?: number }>("PRAGMA user_version");
    expect(Number(row?.user_version)).toBe(3);
    expect((await db.get("SELECT content FROM user_prompts WHERE id = 'existing'"))?.content).toBe(
      "Existing request"
    );
    expect(await db.get("SELECT COUNT(*) AS n FROM pending_capture_evidence")).toMatchObject({
      n: 0,
    });
    await db.close();
  });

  it("adds last_memory_at when metadata v3 runs on a pre-migrated schema", async () => {
    baseDir = mkdtempSync(join(tmpdir(), "schema-meta-v3-"));
    const dbPath = join(baseDir, "metadata.db");
    const native = await connect(dbPath);
    const db = new TursoDb(native);

    await applySchemaMigrations(db, METADATA_DB_MIGRATIONS.slice(0, 2), {
      dbPath,
      label: "metadata-v2",
    });
    await db.run("ALTER TABLE shards ADD COLUMN last_memory_at INTEGER");
    const shardPath = join("projects", "project_a_shard_0.db");
    mkdirSync(join(baseDir, "projects"));
    const shardNative = await connect(join(baseDir, shardPath));
    const shardDb = new TursoDb(shardNative);
    await shardDb.run("CREATE TABLE memories (created_at INTEGER)");
    await shardDb.run("INSERT INTO memories (created_at) VALUES (?)", [1234]);
    await shardDb.close();
    await db.run(
      `INSERT INTO shards (scope, scope_hash, shard_index, db_path, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ["project", "aaaaaaaaaaaaaaaa", 0, shardPath, 0, 1]
    );
    const { CONFIG } = await import("../../src/config.js");
    const originalStoragePath = CONFIG.storagePath;
    CONFIG.storagePath = baseDir;

    const version = await applySchemaMigrations(db, METADATA_DB_MIGRATIONS, {
      dbPath,
      label: "metadata-v3",
    });
    expect(version).toBe(3);
    expect(
      (await db.all<{ name?: string }>("PRAGMA table_info(shards)")).filter(
        (row) => row.name === "last_memory_at"
      )
    ).toHaveLength(1);
    expect(await db.get("SELECT last_memory_at FROM shards")).toMatchObject({
      last_memory_at: 1234,
    });
    CONFIG.storagePath = originalStoragePath;
    await db.close();
  });

  it("migrates memory shards through session_id (v2) and deleted_at (v3)", async () => {
    baseDir = mkdtempSync(join(tmpdir(), "schema-mem-v3-"));
    const dbPath = join(baseDir, "shard.db");
    const native = await connect(dbPath);
    const db = new TursoDb(native);

    const { memoryShardMigrations } = await import("../../src/storage/turso/schema-migrations.js");
    const migrations = memoryShardMigrations(8);
    await applySchemaMigrations(db, [migrations[0]!], {
      dbPath,
      label: "memory-shard-v1",
    });

    await db.run(
      `INSERT INTO memories (
        id, content, vector, container_tag, created_at, updated_at, metadata
      ) VALUES (?, ?, vector32(?), ?, ?, ?, ?)`,
      [
        "mem_legacy",
        "legacy row",
        JSON.stringify([1, 0, 0, 0, 0, 0, 0, 0]),
        "tag",
        Date.now(),
        Date.now(),
        JSON.stringify({ sessionID: "sess_from_meta" }),
      ]
    );

    const version = await applySchemaMigrations(db, migrations, {
      dbPath,
      label: "memory-shard",
    });
    expect(version).toBe(3);

    const row = await db.get<{ session_id: string; deleted_at: number | null }>(
      `SELECT session_id, deleted_at FROM memories WHERE id = ?`,
      ["mem_legacy"]
    );
    expect(row?.session_id).toBe("sess_from_meta");
    expect(row?.deleted_at ?? null).toBeNull();
    await db.close();
  });
});
