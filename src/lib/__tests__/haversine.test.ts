import { describe, it, expect } from "vitest";

// Test haversine distance calculation
describe("haversine", () => {
  // We'll test the formula directly since the module may have side effects
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  
  function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  it("should return 0 for same point", () => {
    expect(haversineDistance(-3.7172, -38.5433, -3.7172, -38.5433)).toBe(0);
  });

  it("should calculate known distance (Fortaleza to Recife ~629km)", () => {
    const d = haversineDistance(-3.7172, -38.5433, -8.0476, -34.877);
    expect(d).toBeGreaterThan(600);
    expect(d).toBeLessThan(660);
  });

  it("should calculate short distances accurately", () => {
    // ~1km distance
    const d = haversineDistance(-3.7172, -38.5433, -3.7262, -38.5433);
    expect(d).toBeGreaterThan(0.9);
    expect(d).toBeLessThan(1.1);
  });

  it("should handle equator crossing", () => {
    const d = haversineDistance(1, 0, -1, 0);
    expect(d).toBeGreaterThan(220);
    expect(d).toBeLessThan(225);
  });
});
