import { type Database } from "@tursodatabase/database";
import type { DatabaseOpts, EncryptionOpts } from "@tursodatabase/database-common";
import { TursoDb } from "./turso-db.js";
export type ConnectFactory = (path: string, opts?: DatabaseOpts) => Promise<Database>;
/** Always-on experimental flags for every Turso open. */
export declare const TURSO_BASE_EXPERIMENTAL_FEATURES: readonly ["encryption", "vacuum"];
/**
 * Multiprocess WAL is Unix-only. On Windows/WASM/32-bit the flag is accepted but
 * ignored (single-process mode) — see Turso multi-process docs.
 */
export declare function supportsTursoMultiprocessWal(platform?: NodeJS.Platform): boolean;
/**
 * Experimental flags required on every Turso open for the current platform.
 * `multiprocessWal: false` opts into single-owner mode (Unix), so a foreign
 * process gets a loud "database is locked" instead of silent divergence.
 */
export declare function tursoExperimentalFeatures(platform?: NodeJS.Platform, multiprocessWal?: boolean): Array<(typeof TURSO_BASE_EXPERIMENTAL_FEATURES)[number] | "multiprocess_wal">;
/**
 * Shared connect options for `@tursodatabase/database`.
 * Always enables encryption; adds multiprocess_wal on Unix so concurrent
 * OpenCode sessions can share the store. Windows stays single-process.
 */
export declare function buildConnectOptions(encryption?: EncryptionOpts | null): DatabaseOpts;
export declare function resolveDatabaseEncryption(): EncryptionOpts | null;
export declare function isTursoMultiProcessLockError(error: unknown): boolean;
export declare function wrapTursoOpenError(dbPath: string, error: unknown): Error;
export declare class TursoConnectionManager {
    private readonly connectFactory;
    private shardIdleMs;
    private readonly connections;
    private readonly pending;
    private readonly closingConnections;
    private closingPromise;
    private readonly idleTimers;
    private readonly idleGeneration;
    /** Paths held open across long jobs (re-embed). Idle eviction must not close them. */
    private readonly leases;
    /**
     * Paths that already had a completed recovery attempt this process (no loop).
     * Set after a successful quarantine or a definitive skip — not when quarantine
     * moved nothing, so a later open can still finish a blocked first attempt.
     */
    private readonly healedPaths;
    private readonly warnedForeignShmPaths;
    constructor(connectFactory?: ConnectFactory, shardIdleMs?: number);
    /** Test hook: shorten idle eviction so a migration can span several intervals. */
    setShardIdleMs(ms: number): void;
    /**
     * Keep this path open until the returned function runs. Idle close is skipped
     * while the lease is held; an explicit closeConnection still works.
     */
    leaseConnection(dbPath: string): () => void;
    /** Restart the idle-close timer. A newer touch cancels an in-flight timer. */
    private touchConnection;
    private clearIdleTimer;
    private clearAllIdleTimers;
    /**
     * Connect, and on a stale-WAL-index failure quarantine the index sidecars once
     * and retry once. Only the two known signatures heal (see #435); any other open
     * error propagates unchanged.
     *
     * Recovery is serialised across processes (they share `storagePath` through
     * `multiprocess_wal`) with `<storagePath>/recovery/<dbstem>.lock`. Under that
     * lock the open is re-attempted before any file is moved, so a peer that
     * healed first leaves us nothing to do. A non-empty WAL is never moved — see
     * `wal-index-recovery.ts` for the data-safety contract.
     */
    private connectWithWalIndexRecovery;
    /**
     * A foreign sqlite process that wrote this store leaves `-shm` next to a
     * Turso `-tshm`. Read-only access is harmless; a foreign writer diverges
     * silently and loses its own next write, so warn once per path. Never delete
     * `-shm` here — it may belong to a live reader.
     */
    private warnOnForeignSqliteShm;
    getConnection(dbPath: string): Promise<TursoDb>;
    closeConnection(dbPath: string): Promise<void>;
    closeAll(): Promise<void>;
    closeAllSync(): void;
}
export declare const tursoConnectionManager: TursoConnectionManager;
//# sourceMappingURL=connection-manager.d.ts.map