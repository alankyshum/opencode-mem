import type { Database } from "@tursodatabase/database";
export type SqlValue = null | string | number | bigint | boolean | Uint8Array | ArrayBuffer;
export type SqlArgs = SqlValue[] | Record<string, SqlValue>;
export interface ResultSet {
    columns: string[];
    columnTypes: string[];
    rows: Array<Record<string, unknown>>;
    rowsAffected: number;
    lastInsertRowid?: number | bigint;
}
type Row = Record<string, unknown>;
/** Minimal transaction handle used by vector insert / API update paths. */
export interface TursoTx {
    execute(statement: {
        sql: string;
        args?: SqlArgs;
    } | string, args?: SqlArgs): Promise<ResultSet>;
    run(sql: string, args?: SqlArgs): Promise<number>;
    get<T extends Row = Row>(sql: string, args?: SqlArgs): Promise<T | null>;
    all<T extends Row = Row>(sql: string, args?: SqlArgs): Promise<T[]>;
}
export declare class TursoDb {
    private readonly database;
    private readonly checkpointTimeoutMs;
    constructor(database: Database, checkpointTimeoutMs?: number);
    getClient(): Database;
    execute(sql: string, args?: SqlArgs): Promise<ResultSet>;
    batch(statements: Array<{
        sql: string;
        args?: SqlArgs;
    }>, mode?: "write" | "read"): Promise<ResultSet[]>;
    get<T extends Row = Row>(sql: string, args?: SqlArgs): Promise<T | null>;
    all<T extends Row = Row>(sql: string, args?: SqlArgs): Promise<T[]>;
    run(sql: string, args?: SqlArgs): Promise<number>;
    transaction<T>(mode: "write" | "read", fn: (tx: TursoTx) => Promise<T>): Promise<T>;
    /**
     * Checkpoint the WAL into the main DB before closing so a SIGKILL during
     * teardown cannot leave a 0-byte `-wal` beside a stale `-tshm` (every later
     * open then fails with "short read on WAL frame"). Never throws: a busy or
     * slow checkpoint is logged and skipped.
     *
     * The timeout only bounds how long we *prefer* to wait before logging a
     * failure — turso's `close()` does not take `execLock`, so we must still
     * await settlement of the pragma before returning. Closing under an
     * in-flight statement would recreate the tear this helper exists to avoid.
     * A truncate stuck on a foreign reader can therefore still hold shutdown
     * past the bound until the reader leaves (or the host SIGKILLs).
     */
    private checkpointBeforeClose;
    close(): Promise<void>;
    /**
     * Close without the WAL checkpoint, for the synchronous `exit` handler where
     * async continuations never run. The turso async `close()` calls the native
     * close in its first statement with nothing awaited before it, so an
     * un-awaited call really does release the handle — but it leaves the `-wal`
     * in place, which is unavoidable without an event loop.
     */
    closeSync(): void;
}
export {};
//# sourceMappingURL=turso-db.d.ts.map