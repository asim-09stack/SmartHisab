/**
 * Error helpers.
 *
 * Writes to SQLite can fail for reasons the user can act on (storage full) and
 * reasons they cannot (a corrupt file). Either way the app must say *something*
 * rather than letting the promise reject silently, so every write path funnels
 * through here.
 */

export function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

/** Log an operation failure. Kept central so a crash reporter can hook in later. */
export function logError(context: string, err: unknown): void {
  if (__DEV__) {
    console.error(`[smart-hisab] ${context}`, err);
  }
}
