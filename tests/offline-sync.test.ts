import { describe, expect, it } from "vitest";
import {
  gpsPlaceholderLabel,
  isConnectionUsable,
  isGpsPlaceholderLabel,
  toGeoPoint,
} from "../src/index";

describe("@epicscrum/offline-sync", () => {
  it("gates background uploads on offline / 2g / data-saver", () => {
    expect(isConnectionUsable({ onLine: false })).toBe(false);
    expect(isConnectionUsable({ onLine: false }, { force: true })).toBe(false);
    expect(isConnectionUsable({ onLine: true, connection: { effectiveType: "2g" } })).toBe(false);
    expect(isConnectionUsable({ onLine: true, connection: { effectiveType: "2g" } }, { force: true })).toBe(true);
    expect(isConnectionUsable({ onLine: true, connection: { saveData: true } })).toBe(false);
    expect(isConnectionUsable({ onLine: true, connection: { effectiveType: "4g" } })).toBe(true);
  });

  it("formats and validates GPS pin placeholders", () => {
    const point = toGeoPoint(
      { coords: { latitude: -26.107567, longitude: 28.056701, accuracy: 12.4 } as GeolocationCoordinates },
      new Date("2026-12-07T10:00:00Z")
    );
    expect(point.accuracy_m).toBe(12);
    const label = gpsPlaceholderLabel(point);
    expect(label).toBe("GPS pin (-26.1076, 28.0567)");
    expect(isGpsPlaceholderLabel(label)).toBe(true);
  });
});
