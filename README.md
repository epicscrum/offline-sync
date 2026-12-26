# @epicscrum/offline-sync

Browser offline-first utilities for queuing work while a device is offline or on a poor
connection, and resuming it reliably once conditions improve:

- a **network-quality gate** that decides whether an automatic upload attempt is worth making
  right now (vs. deferring it to stay queued);
- a **GPS pin capture** helper for attaching a best-effort location to a captured item;
- a **Service Worker Background Sync** wake-up helper so queued items flush as soon as the
  browser allows, without the app needing to be open.

This package does not perform storage, queuing, or network requests itself — it provides pure
decision/formatting helpers and thin wrappers around browser APIs that calling applications
compose into their own offline queue.

## Install

Install with an exact pin (no caret/tilde range) so upgrades are a deliberate, reviewed step:

```bash
npm install --save-exact @epicscrum/offline-sync
```

Requires Node.js >= 20 for build/test tooling. The published package is ESM/CJS dual, with
bundled type declarations (no `@types` package needed).

## API

### Network quality (`isConnectionUsable`, `withTimeout`)

```ts
import {
  isConnectionUsable,
  withTimeout,
  readNetworkSnapshot,
  UploadTimeoutError,
  UPLOAD_TIMEOUT_MS,
  type NetworkSnapshot,
  type NetworkInformationLike,
} from "@epicscrum/offline-sync";
```

- **`readNetworkSnapshot(): NetworkSnapshot`** — reads `navigator.onLine` and the (non-standard)
  Network Information API (`navigator.connection`). Safe to call on the server or in test
  environments without a `navigator` global (returns `{ onLine: true }`).
- **`isConnectionUsable(snapshot = readNetworkSnapshot(), options = {}): boolean`** — the gate
  that decides whether an *automatic* upload attempt should be made right now:
  - Returns `false` whenever `snapshot.onLine` is `false` — this check is never bypassed.
  - `options.force: true` (e.g. a manual "Sync now" tap) bypasses the soft throttle below, but
    never the hard offline check above.
  - Otherwise returns `false` when `connection.saveData === true` (data-saver mode), or when
    `connection.effectiveType` is `"slow-2g"` or `"2g"`.
  - Items should always be written to local storage (e.g. IndexedDB) first; this gate only
    decides whether it's worth *attempting* an upload right now — a `false` result means "leave
    it queued," not "discard it."
- **`UPLOAD_TIMEOUT_MS`** — default timeout (`12_000` ms) used by `withTimeout`.
- **`withTimeout<T>(work: Promise<T>, ms = UPLOAD_TIMEOUT_MS): Promise<T>`** — races `work`
  against a timer and rejects with `UploadTimeoutError` if `work` hasn't settled after `ms`.
  Pairs with the gate above: if an attempt is made but stalls, it times out instead of hanging
  the queue, leaving the item safely queued for the next attempt.
- **`UploadTimeoutError`** — `Error` subclass (`name: "UploadTimeoutError"`) thrown by
  `withTimeout` on timeout.
- **`NetworkSnapshot`** / **`NetworkInformationLike`** — types describing the snapshot shape and
  the subset of the Network Information API this package reads (not present in default DOM
  typings).

### GPS pin capture (`captureCurrentPosition`, `gpsPlaceholderLabel`)

```ts
import {
  captureCurrentPosition,
  toGeoPoint,
  gpsPlaceholderLabel,
  isGpsPlaceholderLabel,
  GpsError,
  type GeoPoint,
  type GpsFailure,
} from "@epicscrum/offline-sync";
```

- **`captureCurrentPosition(geolocation = navigator.geolocation, timeoutMs = 10_000): Promise<GeoPoint>`**
  — wraps `Geolocation.getCurrentPosition` as a promise with `enableHighAccuracy: true` and a
  30s position cache (`maximumAge`). Rejects with a `GpsError` instead of the raw
  `GeolocationPositionError`:
  - `"unsupported"` — no `navigator.geolocation` available (e.g. server-side, or an environment
    without GPS support).
  - `"denied"` — the user denied the permission prompt.
  - `"unavailable"` — any other failure (position unavailable, timeout, etc.).
- **`toGeoPoint(position, now = new Date()): GeoPoint`** — converts a raw
  `GeolocationPosition`-like value into a `GeoPoint`, rounding `lat`/`lng` to 6 decimal places
  and `accuracy_m` to the nearest meter (`null` when accuracy isn't finite).
- **`GeoPoint`** — `{ lat: number; lng: number; accuracy_m: number | null; captured_at: string /* ISO 8601 */ }`.
- **`GpsError`** — `Error` subclass (`name: "GpsError"`) with a `.kind: GpsFailure` field.
- **`GpsFailure`** — `"denied" | "unavailable" | "unsupported"`.
- **`gpsPlaceholderLabel(point: Pick<GeoPoint, "lat" | "lng">): string`** — formats a
  human-readable placeholder label, e.g. `"GPS pin (37.7749, -122.4194)"`, for use before a real
  address/reverse-geocode is available.
- **`isGpsPlaceholderLabel(label: string): boolean`** — tests whether a string matches the
  placeholder format produced by `gpsPlaceholderLabel`, so callers can detect and later replace
  placeholder labels once a real label is resolved.

### Service Worker Background Sync (`registerOfflineServiceWorker`, `notifyBackgroundSync`)

```ts
import {
  registerOfflineServiceWorker,
  notifyBackgroundSync,
  canRegisterServiceWorker,
  BACKGROUND_SYNC_TAG,
  SYNC_MESSAGE_TYPE,
} from "@epicscrum/offline-sync";
```

- **`canRegisterServiceWorker(): boolean`** — `true` only when `window`/`navigator` exist,
  `"serviceWorker" in navigator`, `NODE_ENV !== "test"`, and the page is served over `https:` or
  from `localhost`. Service workers are never registered outside these constraints.
- **`registerOfflineServiceWorker(): Promise<boolean>`** — registers `/sw.js` (the calling app
  must serve a service worker file at that exact path) when `canRegisterServiceWorker()` is
  `true`. Resolves `false` (never throws) if registration is disallowed or fails.
- **`notifyBackgroundSync(): Promise<boolean>`** — after queuing an item, asks the browser to
  fire a Background Sync wake-up via the `SyncManager` API (`registration.sync.register(...)`).
  Resolves `false` when Background Sync isn't supported (e.g. non-Chromium browsers) or
  registration otherwise fails — in that case the queue is expected to flush on next app open
  instead. Never throws.
- **`BACKGROUND_SYNC_TAG`** — `"offline-capture-sync"`, the tag registered with `SyncManager`
  and listened for inside the service worker's `sync` event handler.
- **`SYNC_MESSAGE_TYPE`** — `"OFFLINE_CAPTURE_SYNC"`, the `postMessage` type convention for the
  service worker to notify the page that a sync has occurred.

## Verification

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run build       # emit ESM + CJS + type declarations to dist/
npm run smoke       # import the built ESM entry point to catch packaging errors
```

`npm run prepublishOnly` runs all four in sequence and gates `npm publish`.

## Choosing this package

For guidance on when to depend on this package versus other `@epicscrum/*` packages, see the
[package selection guide](https://github.com/epicscrum/EpicScrum/blob/main/docs/package-selection-guide.md).
