import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearUserScopedDataCache,
  fetchFuelLogs,
  fetchWorkOrders,
  fetchTyres,
  fetchWorkshopVehicles,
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

const tyreA = {
  _id: "tyre-a",
  serialNumber: "TYRE-A",
  vehiclePlate: "TEST-A-100",
  position: "front-left",
  brand: "Test",
  treadDepthMm: 8,
  pressurePsi: 100,
  status: "good",
};

const fuelA = {
  _id: "fuel-a",
  receiptNumber: "FUEL-A",
  vehiclePlate: "TEST-A-100",
  litres: 40,
  costTotal: 60,
  odometerKm: 100,
  station: "Test",
  date: "2026-11-04",
};

function response(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ success: status < 400, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function scopedItems(keyPrefix: string) {
  const key = Object.keys(window.localStorage).find((item) => item.startsWith(`${keyPrefix}:`));
  if (!key) throw new Error(`Expected scoped cache entry for ${keyPrefix}.`);
  return JSON.parse(window.localStorage.getItem(key)!) as {
    userId: string;
    organizationId: string;
    items: unknown[];
  };
}

beforeEach(() => {
  clearUserScopedDataCache();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  clearUserScopedDataCache();
  vi.unstubAllGlobals();
});

describe("workshop, tyre, and fuel cache isolation", () => {
  it("rejects workshop vehicles returned after the authenticated identity changes", async () => {
    let resolveAccountA!: (value: Response) => void;
    setUserScopedDataCacheIdentity({ userId: "manager-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveAccountA = resolve;
    }));
    const requestA = fetchWorkshopVehicles();

    setUserScopedDataCacheIdentity({ userId: "manager-b", organizationId: "organization-b" });
    resolveAccountA(response([vehicleA]));
    await expect(requestA).rejects.toThrow("invalidated by an authentication change");
    expect(Object.keys(window.localStorage)).toHaveLength(0);
  });

  it("rejects delayed work orders after the authenticated identity changes", async () => {
    let resolveAccountA!: (value: Response) => void;
    setUserScopedDataCacheIdentity({ userId: "manager-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveAccountA = resolve;
    }));
    const requestA = fetchWorkOrders();

    setUserScopedDataCacheIdentity({ userId: "manager-b", organizationId: "organization-b" });
    resolveAccountA(response([{ _id: "work-order-a", description: "Account A repair" }]));
    await expect(requestA).rejects.toThrow("invalidated by an authentication change");
    expect(Object.keys(window.localStorage)).toHaveLength(0);
  });

  it.each([
    { label: "tyre", cacheName: "tyres", fetchItems: () => fetchTyres(), data: [tyreA] },
    { label: "fuel", cacheName: "fuel", fetchItems: () => fetchFuelLogs(), data: [fuelA] },
  ])("isolates pending $label reads from the next account", async ({ cacheName, fetchItems, data }) => {
    let resolveAccountA!: (value: Response) => void;
    setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveAccountA = resolve;
    }));
    const requestA = fetchItems();

    setUserScopedDataCacheIdentity({ userId: "driver-b", organizationId: "organization-b" });
    vi.mocked(fetch).mockResolvedValueOnce(response([]));
    await expect(fetchItems()).resolves.toEqual([]);
    resolveAccountA(response(data));
    await expect(requestA).rejects.toThrow("invalidated by an authentication change");
    expect(scopedItems(`fi360_persisted_${cacheName}`)).toMatchObject({
      userId: "driver-b",
      organizationId: "organization-b",
      items: [],
    });
  });

  it.each([401, 403])("does not return cached tyre/fuel entries after HTTP %s", async (status) => {
    for (const [cacheName, fetchItems, data] of [
      ["tyres", () => fetchTyres(), [tyreA]],
      ["fuel", () => fetchFuelLogs(), [fuelA]],
    ] as const) {
      setUserScopedDataCacheIdentity({ userId: "driver-a", organizationId: "organization-a" });
      vi.mocked(fetch).mockResolvedValueOnce(response(data));
      await fetchItems();
      expect(scopedItems(`fi360_persisted_${cacheName}`).items).toHaveLength(1);

      vi.mocked(fetch).mockResolvedValueOnce(response(null, status));
      await expect(fetchItems()).rejects.toThrow(`HTTP ${status}`);
    }
  });

  it("requires a verified account identity for workshop, tyre, and fuel requests", async () => {
    await expect(fetchWorkshopVehicles()).rejects.toThrow("verified user session");
    await expect(fetchTyres()).rejects.toThrow("verified user session");
    await expect(fetchFuelLogs()).rejects.toThrow("verified user session");
    expect(fetch).not.toHaveBeenCalled();
  });
});
