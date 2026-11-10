import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import WorkshopDashboardPage from "../page";

const authState = vi.hoisted(() => ({
  user: { id: "manager-a", organizationId: "organization-a" } as { id: string; organizationId: string } | null,
}));

const api = vi.hoisted(() => ({
  fetchWorkOrders: vi.fn(),
  fetchWorkshopVehicles: vi.fn(),
  createWorkOrder: vi.fn(),
  updateWorkOrderStatus: vi.fn(),
}));

vi.mock("@/lib/auth/AuthContext", () => ({
  useAuth: () => ({ user: authState.user }),
}));

vi.mock("@/lib/api", () => api);
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

const vehicleA = {
  _id: "vehicle-a",
  plateNumber: "TEST-A-100",
  make: "Test",
  model: "A",
  type: "truck",
  status: "active",
};

const vehicleB = {
  ...vehicleA,
  _id: "vehicle-b",
  plateNumber: "TEST-B-200",
};

function workOrder(id: string, description = `Work order ${id}`) {
  return {
    _id: id,
    description,
    type: "inspection" as const,
    status: "scheduled" as const,
    priority: "medium" as const,
  };
}

beforeEach(() => {
  authState.user = { id: "manager-a", organizationId: "organization-a" };
  api.fetchWorkOrders.mockReset().mockResolvedValue([]);
  api.fetchWorkshopVehicles.mockReset();
  api.createWorkOrder.mockReset();
  api.updateWorkOrderStatus.mockReset();
  vi.mocked(toast.error).mockReset();
  vi.mocked(toast.success).mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("workshop vehicle account isolation", () => {
  it("does not keep a delayed previous-account vehicle response in the workshop modal", async () => {
    let resolveAccountA!: (vehicles: typeof vehicleA[]) => void;
    api.fetchWorkshopVehicles.mockImplementationOnce(() =>
      new Promise((resolve) => {
        resolveAccountA = resolve;
      })
    );
    const view = render(<WorkshopDashboardPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Create Work Order" }));
    expect(api.fetchWorkshopVehicles).toHaveBeenCalledTimes(1);

    authState.user = { id: "manager-b", organizationId: "organization-b" };
    view.rerender(<WorkshopDashboardPage />);
    expect(screen.queryByRole("option", { name: /TEST-A-100/ })).toBeNull();

    await act(async () => {
      resolveAccountA([vehicleA]);
      await Promise.resolve();
    });
    expect(screen.queryByText("TEST-A-100")).toBeNull();

    api.fetchWorkshopVehicles.mockResolvedValueOnce([vehicleB]);
    fireEvent.click(screen.getByRole("button", { name: "Create Work Order" }));
    expect(await screen.findByRole("option", { name: /TEST-B-200/ })).not.toBeNull();
    expect(screen.queryByRole("option", { name: /TEST-A-100/ })).toBeNull();
  });
});

describe("workshop work-order identity isolation", () => {
  it("loads and displays work orders for the active account and preserves refresh behavior", async () => {
    let resolveInitial!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders.mockImplementationOnce(() =>
      new Promise((resolve) => {
        resolveInitial = resolve;
      })
    );
    render(<WorkshopDashboardPage />);

    expect(screen.getByText("Loading workshop job cards...")).toBeTruthy();
    await act(async () => {
      resolveInitial([workOrder("a-1", "Account A repair")]);
    });
    expect(await screen.findByText("Account A repair")).toBeTruthy();

    let resolveRefresh!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders.mockImplementationOnce(() =>
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Sync" }));
    expect(screen.getByText("Loading workshop job cards...")).toBeTruthy();
    await act(async () => {
      resolveRefresh([workOrder("a-2", "Refreshed repair")]);
    });
    expect(await screen.findByText("Refreshed repair")).toBeTruthy();
    expect(screen.queryByText("Account A repair")).toBeNull();
  });

  it("hides Account A orders immediately and rejects its delayed response after switching to Account B", async () => {
    let resolveDelayedAccountA!: (orders: ReturnType<typeof workOrder>[]) => void;
    let resolveAccountB!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders
      .mockResolvedValueOnce([workOrder("a-1", "Account A repair")])
      .mockImplementationOnce(() => new Promise((resolve) => { resolveDelayedAccountA = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveAccountB = resolve; }));
    const view = render(<WorkshopDashboardPage />);

    expect(await screen.findByText("Account A repair")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sync" }));

    authState.user = { id: "manager-b", organizationId: "organization-b" };
    view.rerender(<WorkshopDashboardPage />);
    expect(screen.queryByText("Account A repair")).toBeNull();

    await act(async () => {
      resolveDelayedAccountA([workOrder("a-late", "Late Account A repair")]);
    });
    expect(screen.queryByText("Late Account A repair")).toBeNull();

    await act(async () => {
      resolveAccountB([workOrder("b-1", "Account B repair")]);
    });
    expect(await screen.findByText("Account B repair")).toBeTruthy();
  });

  it("rejects a delayed Account B response after switching back to Account A", async () => {
    let resolveAccountB!: (orders: ReturnType<typeof workOrder>[]) => void;
    let resolveAccountAReturn!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders
      .mockResolvedValueOnce([workOrder("a-1", "Account A repair")])
      .mockImplementationOnce(() => new Promise((resolve) => { resolveAccountB = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveAccountAReturn = resolve; }));
    const view = render(<WorkshopDashboardPage />);
    expect(await screen.findByText("Account A repair")).toBeTruthy();

    authState.user = { id: "manager-b", organizationId: "organization-b" };
    view.rerender(<WorkshopDashboardPage />);
    authState.user = { id: "manager-a", organizationId: "organization-a" };
    view.rerender(<WorkshopDashboardPage />);
    expect(screen.queryByText("Account A repair")).toBeNull();

    await act(async () => {
      resolveAccountB([workOrder("b-late", "Late Account B repair")]);
    });
    expect(screen.queryByText("Late Account B repair")).toBeNull();

    await act(async () => {
      resolveAccountAReturn([workOrder("a-2", "Account A current repair")]);
    });
    expect(await screen.findByText("Account A current repair")).toBeTruthy();
  });

  it("invalidates work orders when the organization changes for the same user", async () => {
    let resolveOrganizationA!: (orders: ReturnType<typeof workOrder>[]) => void;
    let resolveOrganizationB!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOrganizationA = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOrganizationB = resolve; }));
    const view = render(<WorkshopDashboardPage />);

    authState.user = { id: "manager-a", organizationId: "organization-b" };
    view.rerender(<WorkshopDashboardPage />);
    await act(async () => {
      resolveOrganizationA([workOrder("org-a", "Organization A repair")]);
    });
    expect(screen.queryByText("Organization A repair")).toBeNull();

    await act(async () => {
      resolveOrganizationB([workOrder("org-b", "Organization B repair")]);
    });
    expect(await screen.findByText("Organization B repair")).toBeTruthy();
  });

  it("does not update state from a pending request after unmount", async () => {
    let resolvePending!: (orders: ReturnType<typeof workOrder>[]) => void;
    api.fetchWorkOrders.mockImplementationOnce(() =>
      new Promise((resolve) => {
        resolvePending = resolve;
      })
    );
    const view = render(<WorkshopDashboardPage />);
    view.unmount();

    await act(async () => {
      resolvePending([workOrder("late", "Unmounted repair")]);
    });
    expect(vi.mocked(toast.error)).not.toHaveBeenCalled();
  });

  it.each([401, 403])("does not expose prior orders after authorization failure HTTP %s", async (status) => {
    api.fetchWorkOrders
      .mockResolvedValueOnce([workOrder("a-1", "Account A repair")])
      .mockRejectedValueOnce(new Error(`HTTP ${status}`));
    const view = render(<WorkshopDashboardPage />);
    expect(await screen.findByText("Account A repair")).toBeTruthy();

    authState.user = { id: "manager-b", organizationId: "organization-b" };
    view.rerender(<WorkshopDashboardPage />);

    expect(screen.queryByText("Account A repair")).toBeNull();
    expect(await screen.findByText("No Work Orders Found")).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith("Failed to load workshop work orders");
  });

  it("reports load failures and returns to the empty state", async () => {
    api.fetchWorkOrders.mockRejectedValueOnce(new Error("network unavailable"));
    render(<WorkshopDashboardPage />);

    expect(await screen.findByText("No Work Orders Found")).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith("Failed to load workshop work orders");
  });
});
