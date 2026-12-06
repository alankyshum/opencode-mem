/**
 * Exclusive cross-process lock for dreaming runs.
 * Returns a release function, or null if another live owner holds the lock.
 */
export declare function tryAcquireDreamingLock(): (() => void) | null;
//# sourceMappingURL=dreaming-lock.d.ts.map