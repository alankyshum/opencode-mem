/** Recover DB files left mid-swap by a crashed encryption migration. */
export declare function recoverInterruptedEncryptSwaps(): Promise<void>;
/**
 * When database encryption is enabled (or a key is configured), convert
 * plaintext shards to encrypted Turso DB files. No-op when encryption is off.
 */
export declare function runDatabaseEncryptionMigration(): Promise<void>;
//# sourceMappingURL=encryption-migrator.d.ts.map