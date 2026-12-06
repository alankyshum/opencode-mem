import { type Stats } from "node:fs";
export declare const TURSO_LOCK_STALE_MS: number;
interface LockState {
    id?: string;
    pid: number;
    timestamp?: string;
    operation?: string;
}
/** Remove only the file inspected by the caller; cleanup must never throw. */
export declare function unlinkTursoLockIfUnchanged(path: string, identity: Pick<Stats, "dev" | "ino">): boolean;
/** Release by acquisition identity, never merely by PID. */
export declare function releaseTursoLock(path: string, expectedId: string): void;
export declare class TursoLockOwnershipLostError extends Error {
    name: string;
}
export declare function isTursoLockOwnershipLostError(error: unknown): error is TursoLockOwnershipLostError;
/** Shared lease check for both write gating and atomic migration acquisition. */
export declare function readLiveTursoLock(path: string): LockState | null;
/** Refresh progress only while this process still owns the lease. */
export declare function heartbeatTursoLock(path: string, expectedId: string): void;
export declare function assertNoTursoMigrationInProgress(): void;
export declare function acquireTursoOperationLock(operation: string): (() => void) & {
    heartbeat: () => void;
};
export {};
//# sourceMappingURL=operation-lock.d.ts.map