/**
 * EPIC-COMMISSION-002 | Network-quality gate for background uploads
 * FILEPATH: src/lib/offline/network-quality.helpers.ts
 *
 * Captures are written to IndexedDB first. This gate only decides whether an *automatic*
 * upload attempt is worthwhile right now: offline, "slow-2g"/"2g" and data-saver connections are
 * deferred, and every attempt is raced against a timeout so a stalled upload leaves the item
 * safely queued instead of being lost.
 */

export const UPLOAD_TIMEOUT_MS = 12_000;

const SLOW_EFFECTIVE_TYPES: ReadonlyArray<string> = ["slow-2g", "2g"];

/** The subset of the Network Information API we read (not in the default DOM lib typings). */
export interface NetworkInformationLike {
  readonly effectiveType?: string;
  readonly saveData?: boolean;
}

export interface NetworkSnapshot {
  readonly onLine: boolean;
  readonly connection?: NetworkInformationLike | null;
}

/** Reads the live browser state; safe on the server and in test environments. */
export function readNetworkSnapshot(): NetworkSnapshot {
  if (typeof navigator === "undefined") return { onLine: true };
  const withConnection = navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  return {
    onLine: navigator.onLine,
    connection: withConnection.connection ?? null,
  };
}

/**
 * True when an automatic upload should be attempted. `force` (the manual "Sync now" tap) bypasses
 * the soft 2g / data-saver throttle but never the hard offline check.
 */
export function isConnectionUsable(
  snapshot: NetworkSnapshot = readNetworkSnapshot(),
  options: { force?: boolean } = {}
): boolean {
  if (!snapshot.onLine) return false;
  if (options.force) return true;
  const connection = snapshot.connection;
  if (!connection) return true;
  if (connection.saveData === true) return false;
  return !SLOW_EFFECTIVE_TYPES.includes(connection.effectiveType ?? "");
}

export class UploadTimeoutError extends Error {
  constructor() {
    super("Upload timed out.");
    this.name = "UploadTimeoutError";
  }
}

/** Rejects with `UploadTimeoutError` when `work` takes longer than `ms`. */
export function withTimeout<T>(
  work: Promise<T>,
  ms: number = UPLOAD_TIMEOUT_MS
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new UploadTimeoutError()), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
