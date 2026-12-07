export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
  readonly accuracy_m: number | null;
  readonly captured_at: string;
}

const PLACEHOLDER = /^GPS pin \(-?\d+\.\d{4}, -?\d+\.\d{4}\)$/;

export type GpsFailure = "denied" | "unavailable" | "unsupported";

export class GpsError extends Error {
  readonly kind: GpsFailure;
  constructor(kind: GpsFailure) {
    super(`GPS ${kind}`);
    this.name = "GpsError";
    this.kind = kind;
  }
}

export function gpsPlaceholderLabel(point: Pick<GeoPoint, "lat" | "lng">): string {
  return `GPS pin (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;
}

export function isGpsPlaceholderLabel(label: string): boolean {
  return PLACEHOLDER.test(label.trim());
}

export function toGeoPoint(
  position: Pick<GeolocationPosition, "coords">,
  now: Date = new Date()
): GeoPoint {
  const { latitude, longitude, accuracy } = position.coords;
  return {
    lat: Number(latitude.toFixed(6)),
    lng: Number(longitude.toFixed(6)),
    accuracy_m: Number.isFinite(accuracy) ? Math.round(accuracy) : null,
    captured_at: now.toISOString(),
  };
}

export function captureCurrentPosition(
  geolocation: Pick<Geolocation, "getCurrentPosition"> | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator.geolocation,
  timeoutMs = 10_000
): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (!geolocation) {
      reject(new GpsError("unsupported"));
      return;
    }
    geolocation.getCurrentPosition(
      (pos) => resolve(toGeoPoint(pos)),
      (err) => {
        if (err && "code" in err && err.code === 1) {
          reject(new GpsError("denied"));
        } else {
          reject(new GpsError("unavailable"));
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30_000 }
    );
  });
}
