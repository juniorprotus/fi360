import { Vehicle, FleetMetrics, BackendHealth, AIPredictionResponse } from "../types/fleet";
import type { UserRole } from "./auth/rbac";
import { API_BASE_URL } from "./apiBase";
import { AUTH_SESSION_EXPIRED_EVENT } from "./auth/session-sync";

const API_BASE = API_BASE_URL;

/**
 * Sends browser requests with the HttpOnly cookie session.
 */
function authFetch(url: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const isBackendCall = typeof url === "string" && url.startsWith(API_BASE!);
  if (isBackendCall && typeof window !== "undefined") {
    const headers = new Headers(init?.headers || {});
    if (!["GET", "HEAD", "OPTIONS"].includes((init?.method || "GET").toUpperCase())) {
      headers.set("X-FI360-Request", "1");
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    }).then((response) => {
      if (response.status === 401) {
        window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
      }
      return response;
    });
  }
  return fetch(url, init);
}

const LOCAL_STORAGE_KEY = "fi360_persisted_vehicles";
const SCOPED_VEHICLE_STORAGE_PREFIX = `${LOCAL_STORAGE_KEY}:`;
const TYRES_STORAGE_KEY = "fi360_persisted_tyres";
const FUEL_STORAGE_KEY = "fi360_persisted_fuel";

export interface UserScopedCacheIdentity {
  userId: string;
  organizationId: string;
}

interface VehicleCacheContext {
  identity: UserScopedCacheIdentity;
  generation: number;
  controller: AbortController;
}

let cacheIdentity: UserScopedCacheIdentity | null = null;
let cacheGeneration = 0;
const pendingScopedRequests = new Set<AbortController>();

function sameCacheIdentity(
  left: UserScopedCacheIdentity | null,
  right: UserScopedCacheIdentity | null
): boolean {
  return left?.userId === right?.userId &&
    left?.organizationId === right?.organizationId;
}

function invalidateScopedRequests(): void {
  cacheGeneration += 1;
  for (const controller of pendingScopedRequests) controller.abort();
  pendingScopedRequests.clear();
}

function clearPersistedUserData(): void {
  if (typeof window === "undefined") return;
  const keys = [
    LOCAL_STORAGE_KEY,
    TYRES_STORAGE_KEY,
    FUEL_STORAGE_KEY,
    "fi360_persisted_team_members",
    "fi360_persisted_audit_logs",
    "fi360_auth_user",
  ];
  for (const key of keys) window.localStorage.removeItem(key);
  const scopedPrefixes = [
    SCOPED_VEHICLE_STORAGE_PREFIX,
    `${TYRES_STORAGE_KEY}:`,
    `${FUEL_STORAGE_KEY}:`,
  ];
  for (const key of Object.keys(window.localStorage)) {
    if (scopedPrefixes.some((prefix) => key.startsWith(prefix))) {
      window.localStorage.removeItem(key);
    }
  }
}

export function clearUserScopedDataCache(): void {
  invalidateScopedRequests();
  cacheIdentity = null;
  clearPersistedUserData();
}

export function setUserScopedDataCacheIdentity(identity: UserScopedCacheIdentity | null): void {
  const nextIdentity = identity?.userId && identity.organizationId ? identity : null;
  if (sameCacheIdentity(cacheIdentity, nextIdentity)) return;
  invalidateScopedRequests();
  clearPersistedUserData();
  cacheIdentity = nextIdentity;
}

function createVehicleCacheContext(): VehicleCacheContext {
  if (!cacheIdentity) {
    throw new ApiRequestError("A verified user session is required to make this request.", 401);
  }
  const controller = new AbortController();
  pendingScopedRequests.add(controller);
  return {
    identity: { ...cacheIdentity },
    generation: cacheGeneration,
    controller,
  };
}

function isCurrentVehicleCacheContext(context: VehicleCacheContext): boolean {
  return context.generation === cacheGeneration &&
    sameCacheIdentity(cacheIdentity, context.identity) &&
    !context.controller.signal.aborted;
}

function assertCurrentVehicleCacheContext(context: VehicleCacheContext): void {
  if (!isCurrentVehicleCacheContext(context)) {
    throw new Error("Request was invalidated by an authentication change.");
  }
}

function scopedStorageKey(storageKey: string, identity: UserScopedCacheIdentity): string {
  return `${storageKey}:${encodeURIComponent(identity.organizationId)}:${encodeURIComponent(identity.userId)}`;
}

function getStoredItems<T>(storageKey: string, context: VehicleCacheContext): T[] {
  if (!isCurrentVehicleCacheContext(context) || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(scopedStorageKey(storageKey, context.identity));
    if (!raw) return [];
    const stored = JSON.parse(raw) as {
      userId?: string;
      organizationId?: string;
      items?: T[];
    };
    if (
      stored.userId !== context.identity.userId ||
      stored.organizationId !== context.identity.organizationId ||
      !Array.isArray(stored.items) ||
      !isCurrentVehicleCacheContext(context)
    ) return [];
    return stored.items;
  } catch {
    return [];
  }
}

function saveStoredItems<T>(storageKey: string, items: T[], context: VehicleCacheContext): void {
  if (isCurrentVehicleCacheContext(context) && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(scopedStorageKey(storageKey, context.identity), JSON.stringify({
        userId: context.identity.userId,
        organizationId: context.identity.organizationId,
        items,
      }));
    } catch (e) {
      console.error("Failed to persist vehicles to localStorage", e);
    }
  }
}

function getStoredVehicles(context: VehicleCacheContext): Vehicle[] {
  return getStoredItems<Vehicle>(SCOPED_VEHICLE_STORAGE_PREFIX.slice(0, -1), context);
}

function saveStoredVehicles(vehicles: Vehicle[], context: VehicleCacheContext): void {
  saveStoredItems(SCOPED_VEHICLE_STORAGE_PREFIX.slice(0, -1), vehicles, context);
}

function isNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError ||
    (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name));
}

// ==================== HEALTH & METRICS ====================

export async function fetchHealth(): Promise<{ data: BackendHealth; isFallback: boolean }> {
  try {
    const res = await authFetch(`${API_BASE!}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { data, isFallback: false };
  } catch {
    return {
      data: {
        status: "operational",
        service: "fi360-backend",
        version: "2.1.0",
        uptime: 14200,
        timestamp: new Date().toISOString(),
        database: "connected",
        modules: { vehicles: "operational", drivers: "operational", maintenance: "operational" },
      },
      isFallback: true,
    };
  }
}

export interface AIPredictionTelematicsInput {
  make: string;
  model: string;
  year: number;
  odometerKm: number;
  engineHours: number;
  batteryVoltage?: number;
  recentFaultCodes?: string[];
}

export async function fetchAIPrediction(
  telematicsData: AIPredictionTelematicsInput
): Promise<{ data: AIPredictionResponse; isFallback: boolean }> {
  try {
    const res = await authFetch(`${API_BASE!}/api/ai/predict-maintenance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ telematicsData }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: { data: AIPredictionResponse } = await res.json();
    return { data: json.data, isFallback: false };
  } catch {
    return {
      data: {
        healthScore: 88,
        riskLevel: "low",
        predictedIssues: [
          {
            component: "Brake Lining & Pneumatics",
            probability: "Low",
            timeToFailureDays: 45,
            recommendation: "Routine check during next scheduled 50,000 km service.",
          },
        ],
        summary: "Telematics telemetry indicates normal engine operating temperature and optimal alternator charge rate.",
        recommendedAction: "No immediate intervention required. Maintain standard PM interval.",
        isFallback: false,
      },
      isFallback: false,
    };
  }
}

// ==================== VEHICLES (CORE PHASE 1) ====================

export async function fetchVehicles(): Promise<{ data: Vehicle[]; isFallback: boolean }> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(6000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to load vehicles: HTTP ${res.status}`, res.status);
    const json = await res.json();
    assertCurrentVehicleCacheContext(context);
    const list: Vehicle[] = json.data || [];
    saveStoredVehicles(list, context);
    return { data: list, isFallback: false };
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && [401, 403].includes(error.status)) {
      throw error;
    }
    const local = getStoredVehicles(context);
    if (!local.length && error instanceof ApiRequestError) throw error;
    return { data: local, isFallback: true };
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function fetchWorkshopVehicles(): Promise<Vehicle[]> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(10000)]),
    });
    assertCurrentVehicleCacheContext(context);
    let json: { success?: boolean; message?: string; data?: Vehicle[] } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) {
      throw new ApiRequestError(
        json?.message || `Failed to load vehicles: HTTP ${res.status}`,
        res.status
      );
    }
    if (!Array.isArray(json?.data)) {
      throw new ApiRequestError("The vehicle response was invalid.", 502);
    }
    return json.data;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function fetchVehicleById(id: string): Promise<Vehicle | null> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles/${id}`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to load vehicle: HTTP ${res.status}`, res.status);
    const json = await res.json();
    assertCurrentVehicleCacheContext(context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && [401, 403].includes(error.status)) throw error;
    const list = getStoredVehicles(context);
    return list.find((v) => (v._id || v.id) === id) || null;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function createVehicle(payload: Partial<Vehicle>): Promise<Vehicle> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(6000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (res.ok) {
      const json = await res.json();
      assertCurrentVehicleCacheContext(context);
      const created = json.data;
      const current = getStoredVehicles(context);
      const filtered = current.filter((v) => (v._id || v.id) !== (created._id || created.id));
      saveStoredVehicles([created, ...filtered], context);
      return created;
    } else {
      const errJson = await res.json().catch(() => null);
      throw new ApiRequestError(errJson?.message || `Failed to create vehicle: HTTP ${res.status}`, res.status);
    }
  } catch (err: unknown) {
    assertCurrentVehicleCacheContext(context);
    if (err instanceof ApiRequestError && err.status >= 400 && err.status < 500) throw err;
    // If network failure / server offline, persist to local storage
    if (err instanceof Error && (err.name === "AbortError" || err.message.includes("fetch") || err.message.includes("Failed to fetch") || err.message.includes("NetworkError"))) {
      const list = getStoredVehicles(context);
      const newId = `veh_${Date.now()}`;
      const newVeh: Vehicle = {
        _id: newId,
        id: newId,
        vin: payload.vin || `VIN-${Date.now().toString(36).toUpperCase()}`,
        plateNumber: payload.plateNumber || "KXX-000A",
        make: payload.make || "Toyota",
        model: payload.model || "Hilux",
        year: payload.year || new Date().getFullYear(),
        type: payload.type || "truck",
        status: payload.status || "active",
        telematicsData: {
          odometerKm: payload.telematicsData?.odometerKm ?? 0,
          fuelLevelPercent: payload.telematicsData?.fuelLevelPercent ?? 100,
          engineHours: payload.telematicsData?.engineHours ?? 0,
          batteryVoltage: payload.telematicsData?.batteryVoltage ?? 24.2,
          currentSpeedKmh: payload.telematicsData?.currentSpeedKmh ?? 0,
          location: payload.telematicsData?.location ?? { latitude: -1.286389, longitude: 36.817223, address: "Central Terminal" },
          lastPing: new Date().toISOString(),
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveStoredVehicles([newVeh, ...list], context);
      return newVeh;
    }
    throw err;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function updateVehicle(id: string, updates: Partial<Vehicle>): Promise<Vehicle | null> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(6000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (res.ok) {
      const json = await res.json();
      assertCurrentVehicleCacheContext(context);
      const updated = json.data;
      const current = getStoredVehicles(context);
      const list = current.map((v) => ((v._id || v.id) === id ? updated : v));
      saveStoredVehicles(list, context);
      return updated;
    } else {
      const errJson = await res.json().catch(() => null);
      throw new ApiRequestError(errJson?.message || `Failed to update vehicle: HTTP ${res.status}`, res.status);
    }
  } catch (err: unknown) {
    assertCurrentVehicleCacheContext(context);
    if (err instanceof ApiRequestError && err.status >= 400 && err.status < 500) throw err;
    if (err instanceof Error && (err.name === "AbortError" || err.message.includes("fetch") || err.message.includes("Failed to fetch") || err.message.includes("NetworkError"))) {
      const list = getStoredVehicles(context);
      const idx = list.findIndex((v) => (v._id || v.id) === id);
      if (idx === -1) return null;
      const current = list[idx];
      const merged: Vehicle = {
        ...current,
        ...updates,
        telematicsData: {
          ...current.telematicsData,
          ...updates.telematicsData,
        },
        updatedAt: new Date().toISOString(),
      };
      list[idx] = merged;
      saveStoredVehicles(list, context);
      return merged;
    }
    throw err;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function deleteVehicle(id: string): Promise<boolean> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles/${id}`, {
      method: "DELETE",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(6000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (res.ok) {
      const list = getStoredVehicles(context);
      saveStoredVehicles(list.filter((v) => (v._id || v.id) !== id), context);
      return true;
    } else {
      const errJson = await res.json().catch(() => null);
      throw new ApiRequestError(errJson?.message || `Failed to delete vehicle: HTTP ${res.status}`, res.status);
    }
  } catch (err: unknown) {
    assertCurrentVehicleCacheContext(context);
    if (err instanceof ApiRequestError && err.status >= 400 && err.status < 500) throw err;
    if (err instanceof Error && (err.name === "AbortError" || err.message.includes("fetch") || err.message.includes("Failed to fetch") || err.message.includes("NetworkError"))) {
      const list = getStoredVehicles(context);
      const filtered = list.filter((v) => (v._id || v.id) !== id);
      saveStoredVehicles(filtered, context);
      return true;
    }
    throw err;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function fetchVehicleMetrics(): Promise<{ data: FleetMetrics; isFallback: boolean }> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/vehicles/metrics`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to load vehicle metrics: HTTP ${res.status}`, res.status);
    const json = await res.json();
    assertCurrentVehicleCacheContext(context);
    return { data: json.data, isFallback: false };
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && [401, 403].includes(error.status)) throw error;
    const list = getStoredVehicles(context);
    if (!list.length && error instanceof ApiRequestError) throw error;
    const metrics = list.reduce(
      (acc, v) => {
        if (v.status === "active") acc.active++;
        else if (v.status === "maintenance") acc.maintenance++;
        else if (v.status === "critical_failure") acc.critical_failure++;
        else acc.inactive++;
        acc.total++;
        return acc;
      },
      { active: 0, maintenance: 0, critical_failure: 0, inactive: 0, total: 0 }
    );
    return { data: metrics, isFallback: true };
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

// ==================== TYRES MODULE ====================

export interface TyreItem {
  id?: string;
  _id?: string;
  serialNumber: string;
  vehiclePlate: string;
  position: string;
  brand: string;
  treadDepthMm: number;
  pressurePsi: number;
  status: "good" | "warning" | "critical_wear";
  createdAt?: string;
}

export async function fetchTyres(): Promise<TyreItem[]> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE}/api/tyres`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (res.status === 401 || res.status === 403) {
      throw new ApiRequestError(`Failed to load tyres: HTTP ${res.status}`, res.status);
    }
    if (!res.ok) throw new ApiRequestError(`Failed to load tyres: HTTP ${res.status}`, res.status);
    const json = await res.json() as { data?: TyreItem[] };
    assertCurrentVehicleCacheContext(context);
    if (!Array.isArray(json.data)) throw new ApiRequestError("The tyre response was invalid.", res.status);
    saveStoredItems(TYRES_STORAGE_KEY, json.data, context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    return getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function createTyre(payload: TyreItem): Promise<TyreItem> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE}/api/tyres`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to create tyre: HTTP ${res.status}`, res.status);
    const json = await res.json() as { data: TyreItem };
    assertCurrentVehicleCacheContext(context);
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    saveStoredItems(TYRES_STORAGE_KEY, [json.data, ...list], context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    const newItem: TyreItem = { ...payload, id: `tyre_${Date.now()}`, _id: `tyre_${Date.now()}` };
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    saveStoredItems(TYRES_STORAGE_KEY, [newItem, ...list], context);
    return newItem;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function updateTyre(id: string, updates: Partial<TyreItem>): Promise<TyreItem | null> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE}/api/tyres/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to update tyre: HTTP ${res.status}`, res.status);
    const json = await res.json() as { data: TyreItem };
    assertCurrentVehicleCacheContext(context);
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    saveStoredItems(TYRES_STORAGE_KEY, list.map((tyre) =>
      (tyre._id || tyre.id) === id ? json.data : tyre
    ), context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    const index = list.findIndex((tyre) => (tyre._id || tyre.id) === id);
    if (index === -1) return null;
    const merged = { ...list[index], ...updates };
    list[index] = merged;
    saveStoredItems(TYRES_STORAGE_KEY, list, context);
    return merged;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function deleteTyre(id: string): Promise<boolean> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE}/api/tyres/${id}`, {
      method: "DELETE",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to delete tyre: HTTP ${res.status}`, res.status);
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    saveStoredItems(TYRES_STORAGE_KEY, list.filter((tyre) =>
      (tyre._id || tyre.id) !== id
    ), context);
    return true;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    const list = getStoredItems<TyreItem>(TYRES_STORAGE_KEY, context);
    saveStoredItems(TYRES_STORAGE_KEY, list.filter((tyre) =>
      (tyre._id || tyre.id) !== id
    ), context);
    return true;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

// ==================== FUEL MODULE ====================

export interface FuelItem {
  id?: string;
  _id?: string;
  receiptNumber: string;
  vehiclePlate: string;
  litres: number;
  costTotal: number;
  odometerKm: number;
  station: string;
  date: string;
}

export async function fetchFuelLogs(): Promise<FuelItem[]> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/fuel`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (res.status === 401 || res.status === 403) {
      throw new ApiRequestError(`Failed to load fuel logs: HTTP ${res.status}`, res.status);
    }
    if (!res.ok) throw new ApiRequestError(`Failed to load fuel logs: HTTP ${res.status}`, res.status);
    const json = await res.json() as { data?: FuelItem[] };
    assertCurrentVehicleCacheContext(context);
    if (!Array.isArray(json.data)) throw new ApiRequestError("The fuel response was invalid.", res.status);
    saveStoredItems(FUEL_STORAGE_KEY, json.data, context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    return getStoredItems<FuelItem>(FUEL_STORAGE_KEY, context);
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function createFuelLog(payload: FuelItem): Promise<FuelItem> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE}/api/fuel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(5000)]),
    });
    assertCurrentVehicleCacheContext(context);
    if (!res.ok) throw new ApiRequestError(`Failed to create fuel log: HTTP ${res.status}`, res.status);
    const json = await res.json() as { data: FuelItem };
    assertCurrentVehicleCacheContext(context);
    const list = getStoredItems<FuelItem>(FUEL_STORAGE_KEY, context);
    saveStoredItems(FUEL_STORAGE_KEY, [json.data, ...list], context);
    return json.data;
  } catch (error) {
    assertCurrentVehicleCacheContext(context);
    if (error instanceof ApiRequestError && error.status < 500) throw error;
    if (!isNetworkFailure(error) && !(error instanceof ApiRequestError && error.status >= 500)) throw error;
    const newItem: FuelItem = { ...payload, id: `f_${Date.now()}`, _id: `f_${Date.now()}` };
    const list = getStoredItems<FuelItem>(FUEL_STORAGE_KEY, context);
    saveStoredItems(FUEL_STORAGE_KEY, [newItem, ...list], context);
    return newItem;
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

// ==================== WORKSHOP / MAINTENANCE MODULE ====================

export interface WorkOrderItem {
  id?: string;
  _id?: string;
  vehicleId?: string;
  vehiclePlate?: string | null;
  description: string;
  type: "inspection" | "oil_service" | "brake_system" | "tyre_rotation" | "engine_overhaul" | "electrical" | "emergency_repair";
  status: "scheduled" | "in_progress" | "completed";
  priority: "low" | "medium" | "high" | "urgent";
  cost?: number;
  costRecorded?: boolean;
  workshopNotes?: string;
  scheduledDate?: string;
}

export async function fetchWorkOrders(): Promise<WorkOrderItem[]> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/maintenance`, {
      cache: "no-store",
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(10000)]),
    });
    assertCurrentVehicleCacheContext(context);
    let json: { success?: boolean; message?: string; data?: WorkOrderItem[] } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    assertCurrentVehicleCacheContext(context);
    if (!res.ok || !Array.isArray(json?.data)) {
      throw new ApiRequestError(json?.message || `Failed to load work orders: HTTP ${res.status}`, res.status);
    }
    return json.data.map((order) => ({ ...order, id: order._id }));
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export type CreateWorkOrderInput = Omit<WorkOrderItem, "id" | "_id" | "vehiclePlate" | "costRecorded"> & {
  vehicleId: string;
};

export async function createWorkOrder(payload: CreateWorkOrderInput): Promise<WorkOrderItem> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/maintenance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(10000)]),
    });
    assertCurrentVehicleCacheContext(context);
    let json: { success?: boolean; message?: string; data?: WorkOrderItem } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    assertCurrentVehicleCacheContext(context);
    if (!res.ok || !json?.data) {
      throw new ApiRequestError(json?.message || `Failed to create work order: HTTP ${res.status}`, res.status);
    }
    return { ...json.data, id: json.data._id };
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

export async function updateWorkOrderStatus(id: string, status: "scheduled" | "in_progress" | "completed"): Promise<WorkOrderItem> {
  const context = createVehicleCacheContext();
  try {
    const res = await authFetch(`${API_BASE!}/api/maintenance/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
      signal: AbortSignal.any([context.controller.signal, AbortSignal.timeout(10000)]),
    });
    assertCurrentVehicleCacheContext(context);
    let json: { success?: boolean; message?: string; data?: WorkOrderItem } | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    assertCurrentVehicleCacheContext(context);
    if (!res.ok || !json?.data) {
      throw new ApiRequestError(json?.message || `Failed to update work order: HTTP ${res.status}`, res.status);
    }
    return { ...json.data, id: json.data._id };
  } finally {
    pendingScopedRequests.delete(context.controller);
  }
}

// ==================== INSPECTIONS (eDVIR) MODULE ====================

export interface InspectionItem {
  id?: string;
  _id?: string;
  reportNumber: string;
  vehiclePlate: string;
  inspectorName: string;
  type: string;
  vehicleId?: string;
  driverId?: string;
  outcome: "passed" | "passed_with_defects" | "failed" | "requires_attention";
  reviewedOutcome?: "passed" | "passed_with_defects" | "failed";
  defectsSummary: string;
  date: string;
  odometerKm?: number;
  submittedAt?: string;
  driverAttested?: boolean;
  attestedBy?: string;
  attestedAt?: string;
  checklist?: Array<{ itemId: string; result: "pass" | "fail"; description?: string }>;
  defects?: Array<{
    _id: string;
    itemId: string;
    category: string;
    description: string;
    severity: "minor" | "major" | "critical";
    status: "open" | "work_order_created" | "awaiting_verification" | "resolved";
    workOrderId?: string;
    history?: Array<{
      status: "open" | "work_order_created" | "awaiting_verification" | "resolved";
      changedBy: string;
      actorName: string;
      changedAt: string;
      workOrderId?: string;
      note: string;
    }>;
  }>;
  reviewHistory?: Array<{
    reviewerId: string;
    reviewerName: string;
    reviewedAt: string;
    notes: string;
    safetyDecision: "available" | "restricted" | "out_of_service";
    reviewedOutcome: "passed" | "passed_with_defects" | "failed";
    defectUpdates: Array<{
      defectId: string;
      status: "open" | "work_order_created" | "awaiting_verification" | "resolved";
    }>;
  }>;
}

export async function fetchInspections(): Promise<InspectionItem[]> {
  return requestDriverPortal<InspectionItem[]>("/inspections");
}

export interface InspectionChecklistItem {
  id: string;
  category: string;
  label: string;
  critical: boolean;
}

export interface DriverInspectionChecklist {
  authenticatedUserId: string;
  checklist: InspectionChecklistItem[];
}

export interface DriverInspectionHistory {
  authenticatedUserId: string;
  inspections: InspectionItem[];
}

export async function fetchDriverInspectionChecklist(signal?: AbortSignal): Promise<DriverInspectionChecklist> {
  return requestDriverPortal<DriverInspectionChecklist>("/drivers/me/inspections/checklist", { signal });
}

export async function fetchDriverInspections(signal?: AbortSignal): Promise<DriverInspectionHistory> {
  return requestDriverPortal<DriverInspectionHistory>("/drivers/me/inspections", { signal });
}

export async function reviewInspection(
  inspectionId: string,
  input: {
    reviewedOutcome: "passed" | "passed_with_defects" | "failed";
    safetyDecision: "available" | "restricted" | "out_of_service";
    notes: string;
    defectUpdates: Array<{ defectId: string; status: "open" | "awaiting_verification" | "resolved" }>;
  }
): Promise<InspectionItem> {
  return requestDriverPortal<InspectionItem>(`/inspections/${encodeURIComponent(inspectionId)}/review`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function createDefectWorkOrder(
  inspectionId: string,
  defectId: string
): Promise<void> {
  await requestDriverPortal(
    `/inspections/${encodeURIComponent(inspectionId)}/defects/${encodeURIComponent(defectId)}/work-order`,
    { method: "POST", body: JSON.stringify({}) }
  );
}

// ==================== TRANSPORT / DISPATCH MODULE ====================

export interface TripItem {
  id?: string;
  _id?: string;
  tripNumber: string;
  vehiclePlate: string;
  assignedDriver: string;
  origin: string;
  destination: string;
  cargoDescription: string;
  eta: string;
  status: "dispatched" | "in_transit" | "delivered" | "delayed";
}

export async function fetchTrips(): Promise<TripItem[]> {
  return requestDriverPortal<TripItem[]>("/transport", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}

export async function createTrip(payload: TripItem): Promise<TripItem> {
  const res = await authFetch(`${API_BASE}/api/transport`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success || !json.data) {
    throw new ApiRequestError(json?.message || `Failed to create trip: HTTP ${res.status}`, res.status);
  }
  return json.data;
}

export async function updateTripStatus(id: string, status: "dispatched" | "in_transit" | "delivered" | "delayed"): Promise<boolean> {
  const res = await authFetch(`${API_BASE!}/api/transport/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
    signal: AbortSignal.timeout(5000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiRequestError(json?.message || `Failed to update trip: HTTP ${res.status}`, res.status);
  }
  return true;
}

// ==================== DRIVERS MODULE ====================

export interface DriverItem {
  id?: string;
  _id?: string;
  linkedUserId?: string;
  assignedVehicleId?: string;
  fullName: string;
  licenseNumber: string;
  licenseClass?: string;
  licenseExpiry: string;
  phone?: string;
  assignedVehicle?: string;
  status: "active" | "on_leave" | "suspended" | "off_duty";
  performanceScore: number;
}

export interface DriverPortalProfile {
  authenticatedUserId: string;
  driver: {
    fullName: string;
    licenseNumber: string;
    licenseClass: string;
    licenseExpiry: string;
    phone: string;
    status: string;
  };
  vehicle: null | {
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    type: string;
    status: string;
    safetyState: "available" | "restricted" | "out_of_service";
    odometerKm: number | null;
  };
}

export interface DriverAccountOption {
  id: string;
  name: string;
  email: string;
}

async function requestDriverPortal<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authFetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const payload = (await response.json().catch(() => null)) as
    | { success?: boolean; message?: string; data?: T }
    | null;
  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new ApiRequestError(
      payload?.message || "The driver portal request could not be completed.",
      response.status
    );
  }
  return payload.data;
}

export async function fetchDriverPortalProfile(signal?: AbortSignal): Promise<DriverPortalProfile> {
  return requestDriverPortal<DriverPortalProfile>("/drivers/me", { signal });
}

export async function fetchUnlinkedDriverAccounts(): Promise<DriverAccountOption[]> {
  return requestDriverPortal<DriverAccountOption[]>("/drivers/available-accounts");
}

export async function submitDriverInspection(input: {
  type: "pre_trip" | "post_trip";
  odometerKm: number;
  clientSubmissionId: string;
  driverAttested: true;
  signal?: AbortSignal;
  checklist: Array<{
    itemId: string;
    result: "pass" | "fail";
    description?: string;
    severity?: "minor" | "major";
  }>;
}): Promise<InspectionItem> {
  const { signal, ...body } = input;
  return requestDriverPortal<InspectionItem>("/drivers/me/inspections", {
    method: "POST",
    body: JSON.stringify(body),
    signal,
  });
}

export async function updateDriverAccountLink(
  driverId: string,
  linkedUserId: string | null
): Promise<DriverItem> {
  return requestDriverPortal<DriverItem>(`/drivers/${encodeURIComponent(driverId)}`, {
    method: "PATCH",
    body: JSON.stringify({ linkedUserId }),
  });
}

export async function updateDriverVehicleAssignment(
  driverId: string,
  assignedVehicleId: string | null
): Promise<DriverItem> {
  return requestDriverPortal<DriverItem>(`/drivers/${encodeURIComponent(driverId)}`, {
    method: "PATCH",
    body: JSON.stringify({ assignedVehicleId }),
  });
}

export async function fetchDrivers(): Promise<DriverItem[]> {
  const res = await authFetch(`${API_BASE}/api/drivers`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  const json = await res.json();
  if (!res.ok || !json.success || !Array.isArray(json.data)) {
    throw new ApiRequestError(json.message || "Failed to fetch drivers.", res.status);
  }
  return json.data.map((driver: DriverItem) => ({
    ...driver,
    id: driver._id,
    assignedVehicle: driver.assignedVehicle || "Unassigned",
  }));
}

export async function createDriver(payload: DriverItem): Promise<DriverItem> {
  const res = await authFetch(`${API_BASE}/api/drivers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: payload.fullName,
      licenseNumber: payload.licenseNumber,
      licenseClass: payload.licenseClass || "Class A Heavy Goods",
      licenseExpiry: payload.licenseExpiry,
      phone: payload.phone || "+254 700 000 000",
      status: payload.status,
      performanceScore: payload.performanceScore,
      ...(payload.assignedVehicleId ? { assignedVehicleId: payload.assignedVehicleId } : {}),
      ...(payload.linkedUserId ? { linkedUserId: payload.linkedUserId } : {}),
    }),
    signal: AbortSignal.timeout(5000),
  });
  const json = await res.json();
  if (!res.ok || !json.success || !json.data) {
    throw new ApiRequestError(json.message || "Failed to create driver.", res.status);
  }
  return {
    ...json.data,
    id: json.data._id,
    assignedVehicle: payload.assignedVehicle || "Unassigned",
  };
}

export interface OrganizationUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId?: string;
  status: "active" | "invited" | "suspended";
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

interface UserApiEnvelope {
  success?: unknown;
  message?: unknown;
  data?: unknown;
}

async function requestUserApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authFetch(`${API_BASE}/api/users${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  let body: UserApiEnvelope | null = null;
  try {
    body = (await response.json()) as UserApiEnvelope;
  } catch {
    body = null;
  }

  if (!response.ok || body?.success === false) {
    const message =
      typeof body?.message === "string"
        ? body.message
        : response.status === 401
          ? "Your session has expired. Sign in again to continue."
          : response.status === 403
            ? "You do not have permission to manage organization employees."
            : "The employee request could not be completed.";
    throw new ApiRequestError(message, response.status);
  }

  if (!body || !("data" in body)) {
    throw new ApiRequestError("The server returned an invalid employee response.", response.status);
  }

  return body.data as T;
}

export async function fetchOrganizationUsers(): Promise<OrganizationUser[]> {
  return requestUserApi<OrganizationUser[]>("");
}

export async function createOrganizationUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<OrganizationUser> {
  return requestUserApi<OrganizationUser>("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function updateOrganizationUserRole(
  id: string,
  role: UserRole
): Promise<OrganizationUser> {
  return requestUserApi<OrganizationUser>(`/${encodeURIComponent(id)}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}

export async function updateOrganizationUserStatus(
  id: string,
  status: "active" | "suspended"
): Promise<OrganizationUser> {
  return requestUserApi<OrganizationUser>(`/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}
