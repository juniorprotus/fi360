import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearUserScopedDataCache,
  fetchVehicles,
  setUserScopedDataCacheIdentity,
} from "../api";

const vehicleA = {
  _id: "vehicle-a",
  vin: "TEST-VIN-A",
  plateNumber: "TEST-A-100",
  make: "Test",
  model: "Truck",
  year: 2025,
  type: "truck",
  status: "active",
  organizationId: "organization-a",
  telematicsData: {
    odometerKm: 100,
    fuelLevelPercent: 80,
    engineHours: 10,
    currentSpeedKmh: 0,
  },
};

const vehicleB = {
  ...vehicleA,
  _id: "vehicle-b",
  vin: "TEST-VIN-B",
  plateNumber: "TEST-B-200",
  organizationId: "organization-b",
};

function response(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ success: status < 400, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function scopedVehicleStorage(): { key: string; value: { userId: string; organizationId: string; items: unknown[] } } {
  const key = Object.keys(window.localStorage).find((item) =>
    item.startsWith("fi360_persisted_vehicles:")
  );
  if (!key) throw new Error("Expected an account-scoped vehicle cache.");
  return { key, value: JSON.parse(window.localStorage.getItem(key)!) };
}

beforeEach(() => {
  clearUserScopedDataCache();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  clearUserScopedDataCache();
  vi.unstubAllGlobals();
});

describe("vehicle cache ownership", () => {
  it("does not allow a delayed Account A response to write into Account B's cache", async () => {
    let resolveAccountA!: (value: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveAccountA = resolve;
    }));

    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    const requestA = fetchVehicles();
    setUserScopedDataCacheIdentity({ userId: "driver-b", organizationId: "organization-b" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleB]));

    await expect(fetchVehicles()).resolves.toMatchObject({
      data: [{ plateNumber: "TEST-B-200" }],
      isFallback: false,
    });
    resolveAccountA(response([vehicleA]));
    await expect(requestA).rejects.toThrow("invalidated by an authentication change");

    const cache = scopedVehicleStorage();
    expect(cache.value).toMatchObject({
      userId: "driver-b",
      organizationId: "organization-b",
      items: [{ plateNumber: "TEST-B-200" }],
    });
    expect(cache.value.items).not.toContainEqual(expect.objectContaining({ plateNumber: "TEST-A-100" }));
  });

  it("does not reuse cached vehicles across organizations for the same user", async () => {
    setUserScopedDataCacheIdentity({ userId: "manager", organizationId: "organization-a" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleA]));
    await fetchVehicles();

    setUserScopedDataCacheIdentity({ userId: "manager", organizationId: "organization-b" });
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(fetchVehicles()).resolves.toMatchObject({ data: [], isFallback: true });
    expect(Object.keys(window.localStorage).filter((key) => key.startsWith("fi360_persisted_vehicles:"))).toHaveLength(0);
  });

  it.each([401, 403])("never falls back to cached vehicles after HTTP %s", async (status) => {
    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleA]));
    await fetchVehicles();
    vi.mocked(fetch).mockResolvedValueOnce(response(null, status));

    await expect(fetchVehicles()).rejects.toThrow(`HTTP ${status}`);
  });

  it("rejects cache contents whose stored owner does not match the verified identity", async () => {
    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleA]));
    await fetchVehicles();

    const cache = scopedVehicleStorage();
    window.localStorage.setItem(cache.key, JSON.stringify({
      ...cache.value,
      userId: "driver-b",
    }));
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(fetchVehicles()).resolves.toMatchObject({ data: [], isFallback: true });
  });

  it("does not let a pending request repopulate cache after logout and re-login", async () => {
    let resolveAccountA!: (value: Response) => void;
    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveAccountA = resolve;
    }));
    const requestA = fetchVehicles();

    clearUserScopedDataCache();
    setUserScopedDataCacheIdentity({ userId: "driver-b", organizationId: "organization-b" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleB]));
    await fetchVehicles();

    resolveAccountA(response([vehicleA]));
    await expect(requestA).rejects.toThrow("invalidated by an authentication change");
    expect(scopedVehicleStorage().value.items).toMatchObject([
      { plateNumber: "TEST-B-200" },
    ]);
  });

  it("loads and persists vehicles for the active verified user", async () => {
    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockResolvedValueOnce(response([vehicleA]));

    await expect(fetchVehicles()).resolves.toMatchObject({
      data: [{ plateNumber: "TEST-A-100" }],
      isFallback: false,
    });
    expect(scopedVehicleStorage().value).toMatchObject({
      userId: "driver-a",
      organizationId: "organization-a",
    });
  });
});
