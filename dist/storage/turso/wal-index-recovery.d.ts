import type { DatabaseOpts } from "@tursodatabase/database-common";
import type { ConnectFactory } from "./connection-manager.js";
/**
 * Index sidecars that are moved aside. The WAL itself is handled separately.
 * `-tshm` is moved first: it is the Turso index that blocks open, so a partial
 * quarantine that stops after the first rename is more likely to already heal.
 */
export declare const WAL_INDEX_SIDECAR_SUFFIXES: readonly ["-tshm", "-shm"];
export declare const WAL_FILE_SUFFIX = "-wal";
/** A lock older than this is assumed to belong to a crashed healer. */
export declare const RECOVERY_LOCK_STALE_MS: number;
/** True for the two "stale WAL index" open failures that self-heal can repair. */
export declare function isWalIndexCorruptionError(error: unknown): boolean;
export type WalIndexRecoveryResult = {
    status: "quarantined";
    quarantineDir: string | null;
    moved: string[];
    removedEmptyWal: boolean;
    retainedWalBytes: number;
} | {
    status: "skipped";
    reason: string;
} | {
    status: "failed";
    reason: string;
    quarantineDir: string | null;
    moved: string[];
};
export interface RecoveryLock {
    lockPath: string;
    /** True when the previous owner's lock looked abandoned and was replaced. */
    tookOverStaleLock: boolean;
    /** Idempotent, never throws. */
    release(): void;
}
export declare function recoveryLockPathFor(dbPath: string): string;
/**
 * Take the per-database recovery lock, or return null when a live process owns
 * it. The lock file is created with `O_EXCL`, so two healers can never both win.
 * A lock whose mtime is older than `RECOVERY_LOCK_STALE_MS` is treated as a
 * crashed healer's and taken over (reported via `tookOverStaleLock`).
 */
export declare function acquireRecoveryLock(dbPath: string): RecoveryLock | null;
/**
 * Move the WAL *index* sidecars of an unopenable store into
 * `<storagePath>/recovery/<dbstem>-<timestamp>/` so the next open rebuilds them.
 * A non-empty `-wal` is deliberately left in place (see the module doc comment);
 * only an absent or 0-byte `-wal` is deleted.
 */
export declare function quarantineWalSidecars(dbPath: string, connectFactory: ConnectFactory, opts: DatabaseOpts): Promise<WalIndexRecoveryResult>;
//# sourceMappingURL=wal-index-recovery.d.ts.map