/**
 * EPIC-COMMISSION-002 | Service Worker registration + Background Sync wake-up
 * FILEPATH: src/lib/offline/register-sw.client.ts
 *
 * `/sw.js` is registered on HTTPS or localhost only, and never in test environments. After a
 * slip or trip is queued we ask the browser (Chrome / Android PWAs) to fire the
 * `offline-capture-sync` Background Sync tag; browsers without the API simply flush on next open.
 */

export const BACKGROUND_SYNC_TAG = "offline-capture-sync";
export const SYNC_MESSAGE_TYPE = "OFFLINE_CAPTURE_SYNC";

interface SyncManagerLike {
  register(tag: string): Promise<void>;
}
type RegistrationWithSync = ServiceWorkerRegistration & {
  sync?: SyncManagerLike;
};

export function canRegisterServiceWorker(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined")
    return false;
  if (!("serviceWorker" in navigator)) return false;
  if (process.env.NODE_ENV === "test") return false;
  const { protocol, hostname } = window.location;
  return protocol === "https:" || hostname === "localhost";
}

export async function registerOfflineServiceWorker(): Promise<boolean> {
  if (!canRegisterServiceWorker()) return false;
  try {
    await navigator.serviceWorker.register("/sw.js");
    return true;
  } catch {
    return false;
  }
}

/** Requests a Background Sync wake-up; resolves `false` when the API is unsupported. */
export async function notifyBackgroundSync(): Promise<boolean> {
  if (!canRegisterServiceWorker()) return false;
  try {
    const registration = (await navigator.serviceWorker
      .ready) as RegistrationWithSync;
    if (!registration.sync) return false;
    await registration.sync.register(BACKGROUND_SYNC_TAG);
    return true;
  } catch {
    return false;
  }
}
