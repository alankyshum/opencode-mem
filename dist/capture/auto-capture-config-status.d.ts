/** Toast/log copy when auto-capture is on but no provider is ready (#424). */
export declare function buildAutoCaptureConfigReminderMessage(issues: string[]): string;
/** Minimal toast client shape; accepts OpenCode's OpencodeClient.tui. */
type AutoCaptureStatusToastClient = {
    tui?: {
        showToast?: (input: any) => Promise<unknown>;
    };
};
/**
 * Log (and optionally toast) when auto-capture cannot run due to missing
 * provider config. Toast is gated by showErrorToasts like other error notices.
 */
export declare function notifyAutoCaptureProviderStatus(client?: AutoCaptureStatusToastClient): void;
export {};
//# sourceMappingURL=auto-capture-config-status.d.ts.map