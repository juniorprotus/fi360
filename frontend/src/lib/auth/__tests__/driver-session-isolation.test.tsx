import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import DriverPortalPage from "@/app/(dashboard)/dashboard/driver/page";
import { AuthProvider, useAuth } from "../AuthContext";
import { AUTH_SESSION_CHANGE_STORAGE_KEY } from "../session-sync";
import type { InspectionItem } from "@/lib/api";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  usePathname: () => "/dashboard/driver",
}));

type TestAccount = {
  id: string;
  name: string;
  organizationId: string;
  vehiclePlate: string;
  inspection: InspectionItem;
};

const accountA: TestAccount = {
  id: "driver-account-a",
  name: "Driver A",
  organizationId: "organization-a",
  vehiclePlate: "TEST-A-100",
  inspection: {
    _id: "inspection-a",
    reportNumber: "EDVIR-A-1",
    vehiclePlate: "TEST-A-100",
    inspectorName: "Driver A",
    type: "pre_trip",
    outcome: "failed",
    defectsSummary: "Brake issue",
    date: "2026-11-01",
    defects: [{
      _id: "defect-a",
      itemId: "brakes",
      category: "Brakes",
      severity: "major",
      description: "PRIVATE-A-DEFECT",
      status: "open",
    }],
  },
};

const accountB: TestAccount = {
  id: "driver-account-b",
  name: "Driver B",
  organizationId: "organization-b",
  vehiclePlate: "TEST-B-200",
  inspection: {
    _id: "inspection-b",
    reportNumber: "EDVIR-B-1",
    vehiclePlate: "TEST-B-200",
    inspectorName: "Driver B",
    type: "pre_trip",
    outcome: "passed",
    defectsSummary: "No defects",
    date: "2026-11-02",
  },
};

let activeAccount: TestAccount | null;
let profileAResponse: Promise<Response> | null;
let logoutStatus = 200;
let logoutNetworkFailure = false;

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createProfile(account: TestAccount) {
  return {
    authenticatedUserId: account.id,
    driver: {
      fullName: account.name,
      licenseNumber: `LICENSE-${account.id}`,
      licenseClass: "Class A",
      licenseExpiry: "2028-01-01",
      phone: "000",
      status: "active",
    },
    vehicle: {
      plateNumber: account.vehiclePlate,
      make: "Test",
      model: "Truck",
      year: 2025,
      type: "truck",
      status: "active",
      safetyState: "available" as const,
      odometerKm: 100,
    },
  };
}

function LogoutControl() {
  const { logout } = useAuth();
  const [logoutError, setLogoutError] = React.useState("");
  return (
    <>
      <button onClick={() => void logout().catch((error: unknown) =>
        setLogoutError(error instanceof Error ? error.message : "Logout failed")
      )}>Sign out</button>
      {logoutError && <p role="alert">{logoutError}</p>}
    </>
  );
}

function renderPortal() {
  return render(
    <AuthProvider>
      <ProtectedRoute>
        <DriverPortalPage />
      </ProtectedRoute>
      <LogoutControl />
    </AuthProvider>
  );
}

async function waitForAccount(account: TestAccount) {
  await screen.findByRole("heading", {
    name: new RegExp(account.inspection.reportNumber),
  });
}

async function signalSharedCookieChange() {
  await act(async () => {
    window.dispatchEvent(new StorageEvent("storage", {
      key: AUTH_SESSION_CHANGE_STORAGE_KEY,
      newValue: crypto.randomUUID(),
    }));
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  activeAccount = accountA;
  profileAResponse = null;
  logoutStatus = 200;
  logoutNetworkFailure = false;
  navigation.push.mockReset();
  navigation.replace.mockReset();

  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/api/auth/me")) {
      if (!activeAccount) return response({ success: false }, 401);
      return response({
        success: true,
        user: {
          userId: activeAccount.id,
          name: activeAccount.name,
          email: `${activeAccount.id}@example.test`,
          role: "driver",
          organizationId: activeAccount.organizationId,
        },
      });
    }

    if (url.pathname.endsWith("/api/drivers/me")) {
      if (!activeAccount) return response({ success: false }, 401);
      if (activeAccount.id === accountA.id && profileAResponse) return profileAResponse;
      return response({ success: true, data: createProfile(activeAccount) });
    }

    if (url.pathname.endsWith("/api/drivers/me/inspections/checklist")) {
      if (!activeAccount) return response({ success: false }, 401);
      return response({
        success: true,
        data: {
          authenticatedUserId: activeAccount.id,
          checklist: [{ id: "brakes", category: "Brakes", label: "Check brakes", critical: true }],
        },
      });
    }

    if (url.pathname.endsWith("/api/drivers/me/inspections")) {
      if (!activeAccount) return response({ success: false }, 401);
      return response({
        success: true,
        data: {
          authenticatedUserId: activeAccount.id,
          inspections: [activeAccount.inspection],
        },
      });
    }

    if (url.pathname.endsWith("/api/auth/logout")) {
      if (logoutNetworkFailure) throw new TypeError("Failed to fetch");
      return response(
        { success: logoutStatus === 200 },
        logoutStatus
      );
    }
    return response({ success: false, message: "Not found" }, 404);
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("driver portal session isolation", () => {
  it("loads the authenticated driver's profile, assigned vehicle, and inspection history", async () => {
    renderPortal();
    await waitForAccount(accountA);

    expect(screen.getByText("Assigned: TEST-A-100")).not.toBeNull();
    expect(screen.getByText("PRIVATE-A-DEFECT")).not.toBeNull();
    const profileRequest = vi.mocked(fetch).mock.calls.find(([input]) =>
      String(input).includes("/api/drivers/me")
    );
    expect(profileRequest?.[1]?.cache).toBe("no-store");
  });

  it("hides Account A immediately on a shared-cookie change and then shows only Account B", async () => {
    renderPortal();
    await waitForAccount(accountA);

    window.localStorage.setItem("fi360_persisted_vehicles", "account-a-vehicles");
    window.localStorage.setItem("fi360_persisted_tyres", "account-a-tyres");
    window.localStorage.setItem("fi360_persisted_fuel", "account-a-fuel");
    window.localStorage.setItem("fi360_persisted_team_members", "account-a-members");
    window.localStorage.setItem("fi360_persisted_audit_logs", "account-a-audit");
    window.localStorage.setItem("fi360_auth_user", "account-a-user");
    activeAccount = accountB;
    await signalSharedCookieChange();
    await waitForAccount(accountB);

    expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull();
    expect(screen.getByText("Assigned: TEST-B-200")).not.toBeNull();
    expect(window.localStorage.getItem("fi360_persisted_vehicles")).toBeNull();
    expect(window.localStorage.getItem("fi360_persisted_tyres")).toBeNull();
    expect(window.localStorage.getItem("fi360_persisted_fuel")).toBeNull();
    expect(window.localStorage.getItem("fi360_persisted_team_members")).toBeNull();
    expect(window.localStorage.getItem("fi360_persisted_audit_logs")).toBeNull();
    expect(window.localStorage.getItem("fi360_auth_user")).toBeNull();
  });

  it("ignores an Account A profile response that arrives after Account B becomes active", async () => {
    let responseA: (value: Response) => void = () => undefined;
    profileAResponse = new Promise<Response>((resolve) => {
      responseA = resolve;
    });

    renderPortal();
    await waitFor(() => expect(vi.mocked(fetch).mock.calls.some(([input]) =>
      String(input).endsWith("/api/drivers/me")
    )).toBe(true));

    activeAccount = accountB;
    await signalSharedCookieChange();
    await waitForAccount(accountB);

    await act(async () => {
      responseA(response({ success: true, data: createProfile(accountA) }));
      await Promise.resolve();
    });

    expect(screen.getByText("Assigned: TEST-B-200")).not.toBeNull();
    expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull();
  });

  it("removes protected data on logout and when the session expires", async () => {
    const { unmount } = renderPortal();
    await waitForAccount(accountA);

    fireEvent.click(screen.getByText("Sign out"));
    await waitFor(() => expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull());

    unmount();
    activeAccount = accountA;
    renderPortal();
    await waitForAccount(accountA);
    activeAccount = null;
    await signalSharedCookieChange();

    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/login"));
    expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull();
  });

  it("clears local protected data but reports when the server rejects logout", async () => {
    logoutStatus = 503;
    renderPortal();
    await waitForAccount(accountA);

    fireEvent.click(screen.getByText("Sign out"));
    expect((await screen.findByRole("alert")).textContent).toContain("server session may remain active");
    expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull();
    expect(navigation.push).toHaveBeenCalledWith("/login");
  });

  it("clears local protected data and reports a logout network failure", async () => {
    logoutNetworkFailure = true;
    renderPortal();
    await waitForAccount(accountA);

    fireEvent.click(screen.getByText("Sign out"));
    expect((await screen.findByRole("alert")).textContent).toContain("Could not contact the server");
    expect(screen.queryByText("PRIVATE-A-DEFECT")).toBeNull();
    expect(navigation.push).toHaveBeenCalledWith("/login");
  });

  it("refreshes the assigned vehicle from the authenticated backend profile", async () => {
    renderPortal();
    await waitForAccount(accountA);
    activeAccount = { ...accountA, vehiclePlate: "TEST-A-UPDATED" };

    fireEvent.click(screen.getByText("Refresh"));
    await screen.findByText("Assigned: TEST-A-UPDATED");

    expect(screen.queryByText("Assigned: TEST-A-100")).toBeNull();
  });
});
