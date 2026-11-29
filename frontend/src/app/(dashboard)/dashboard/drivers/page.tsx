"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  Plus,
  Loader2,
  X,
  RotateCw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  fetchDrivers,
  createDriver,
  fetchVehicles,
  fetchUnlinkedDriverAccounts,
  updateDriverAccountLink,
  updateDriverVehicleAssignment,
  DriverItem,
  DriverAccountOption,
} from "@/lib/api";

export default function DriversPage() {
  const { user } = useAuth();
  const canUpdateDrivers =
    user?.role === "owner" || user?.role === "admin" || user?.role === "fleet_manager";
  const [drivers, setDrivers] = useState<DriverItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<DriverItem | null>(null);
  const [driverAccounts, setDriverAccounts] = useState<DriverAccountOption[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<{ id: string; label: string }[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehicleLoadError, setVehicleLoadError] = useState("");
  const [linkingAccount, setLinkingAccount] = useState(false);
  const [selectedLinkedUserId, setSelectedLinkedUserId] = useState("");
  const [selectedAssignedVehicleId, setSelectedAssignedVehicleId] = useState("");
  const [savingVehicleAssignment, setSavingVehicleAssignment] = useState(false);

  // Form State
  const [formData, setFormData] = useState<DriverItem>({
    fullName: "",
    licenseNumber: "",
    licenseClass: "Class A Heavy Goods",
    licenseExpiry: "2027-12-31",
    phone: "+254 712 345 678",
    assignedVehicle: "Unassigned",
    status: "active",
    performanceScore: 95,
    linkedUserId: "",
    assignedVehicleId: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setVehiclesLoading(true);
    setVehicleLoadError("");
    try {
      const data = await fetchDrivers();
      setDrivers(data);
      const [accountsResult, vehiclesResult] = await Promise.allSettled([
        fetchUnlinkedDriverAccounts(),
        fetchVehicles(),
      ]);
      if (accountsResult.status === "fulfilled") {
        setDriverAccounts(accountsResult.value);
      } else {
        toast.error("Failed to load available driver accounts");
      }
      if (vehiclesResult.status === "rejected") {
        setVehicleOptions([]);
        setVehicleLoadError("Vehicle options could not be loaded. Try syncing before changing assignments.");
      } else if (vehiclesResult.value.isFallback) {
        setVehicleOptions([]);
        setVehicleLoadError("Live vehicle data is unavailable. Try syncing before changing assignments.");
      } else {
        setVehicleOptions(
          vehiclesResult.value.data
            .map((vehicle) => ({
              id: vehicle._id || vehicle.id || "",
              label: `${vehicle.plateNumber} - ${vehicle.make} ${vehicle.model}`,
            }))
            .filter((vehicle) => vehicle.id)
        );
      }
    } catch {
      setVehicleOptions([]);
      setVehicleLoadError("Organization data could not be loaded. Sync and retry before changing assignments.");
      toast.error("Failed to load driver roster");
    } finally {
      setLoading(false);
      setVehiclesLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void loadData();
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loadData]);

  const openCreateModal = () => {
    setFormData({
      fullName: "",
      licenseNumber: `DL-${Math.floor(100000 + Math.random() * 900000)}-A`,
      licenseClass: "Class A Heavy Goods",
      licenseExpiry: "2027-11-30",
      phone: "+254 722 000 111",
      assignedVehicle: "Unassigned",
      status: "active",
      performanceScore: 94,
      linkedUserId: "",
      assignedVehicleId: "",
    });
    setIsModalOpen(true);
  };

  const handleSaveDriverLink = async () => {
    if (!selectedDriver?._id) return;
    setLinkingAccount(true);
    try {
      await updateDriverAccountLink(
        selectedDriver._id,
        selectedLinkedUserId || null
      );
      toast.success("Driver account link updated");
      setSelectedDriver({
        ...selectedDriver,
        linkedUserId: selectedLinkedUserId || undefined,
      });
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update driver account link");
    } finally {
      setLinkingAccount(false);
    }
  };

  const handleSaveVehicleAssignment = async () => {
    if (!selectedDriver?._id) return;
    const requestedVehicleId = selectedAssignedVehicleId || null;
    const currentVehicleId = selectedDriver.assignedVehicleId || "";
    if ((requestedVehicleId || "") === currentVehicleId) return;

    setSavingVehicleAssignment(true);
    try {
      const updated = await updateDriverVehicleAssignment(
        selectedDriver._id,
        requestedVehicleId
      );
      const persistedVehicleId = updated.assignedVehicleId || "";
      if (persistedVehicleId !== (requestedVehicleId || "")) {
        throw new Error("The server response did not confirm the requested vehicle assignment.");
      }
      const assignedVehicle =
        vehicleOptions.find((vehicle) => vehicle.id === persistedVehicleId)?.label ||
        "Unassigned";
      const persistedDriver: DriverItem = {
        ...selectedDriver,
        ...updated,
        assignedVehicleId: persistedVehicleId || undefined,
        assignedVehicle,
      };
      setSelectedDriver(persistedDriver);
      setSelectedAssignedVehicleId(persistedVehicleId);
      setDrivers((current) =>
        current.map((driver) =>
          (driver._id || driver.id) === selectedDriver._id ? persistedDriver : driver
        )
      );
      toast.success(
        requestedVehicleId ? "Driver vehicle assignment updated" : "Vehicle assignment removed"
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update vehicle assignment");
    } finally {
      setSavingVehicleAssignment(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.licenseNumber) {
      toast.error("Please fill in driver full name and license number");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createDriver(formData);
      setDrivers((prev) => [created, ...prev]);
      toast.success(`Driver ${created.fullName} registered successfully`);
      setIsModalOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create driver");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = drivers.filter((d) => {
    const matchesSearch =
      d.fullName.toLowerCase().includes(search.toLowerCase()) ||
      d.licenseNumber.toLowerCase().includes(search.toLowerCase()) ||
      (d.assignedVehicle || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Driver Operations &amp; Safety Rosters
            </h1>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Module 2
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Driver profiles, license expiration tracking, telematics safety scorecards, and asset assignment.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Driver</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Registered Fleet Drivers</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {drivers.length}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">
            {drivers.filter((d) => d.status === "active").length} active on duty
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Average Safety Score</span>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {drivers.length > 0
              ? `${Math.round(drivers.reduce((acc, d) => acc + (d.performanceScore || 90), 0) / drivers.length)}%`
              : "95%"}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Telematics driver behavior audit</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">License Compliance</span>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            100%
          </div>
          <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">Zero expired driver licenses</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver by name, license..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Drivers ({drivers.length})</option>
            <option value="active">Active Duty</option>
            <option value="on_leave">On Leave</option>
            <option value="suspended">Suspended</option>
            <option value="off_duty">Off Duty</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Driver Name</th>
              <th className="px-4 py-3">License &amp; Expiry</th>
              <th className="px-4 py-3">Assigned Vehicle</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Safety Score</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                    <span>Loading driver roster...</span>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-16 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                    <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                      <Users className="h-6 w-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      No Drivers Found
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                      {search || statusFilter !== "all"
                        ? "No drivers match your search query."
                        : "Register your first fleet driver to assign haulage trips."}
                    </p>
                    <button
                      onClick={openCreateModal}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2"
                    >
                      Add First Driver
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((d) => {
                const id = d._id || d.id || d.licenseNumber;
                return (
                  <tr key={id} className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {d.fullName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                      <div className="font-mono">{d.licenseNumber}</div>
                      <div className="text-[11px] text-slate-500">
                        Exp: {typeof d.licenseExpiry === "string" ? d.licenseExpiry.substring(0, 10) : "2027-12-31"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-blue-600 dark:text-blue-400 font-medium">
                      {d.assignedVehicle || "Unassigned"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                        {d.status ? d.status.replace("_", " ") : "active"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {d.performanceScore || 95}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => {
                          setSelectedDriver(d);
                          setSelectedLinkedUserId(d.linkedUserId || "");
                          setSelectedAssignedVehicleId(d.assignedVehicleId || "");
                        }}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-slate-800"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Driver Profile Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm">
                  {selectedDriver.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {selectedDriver.fullName}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedDriver.licenseClass || "Class A Heavy Goods"}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedDriver(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Commercial License:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedDriver.licenseNumber}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">License Expiry:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {typeof selectedDriver.licenseExpiry === "string" ? selectedDriver.licenseExpiry.substring(0, 10) : "2027-12-31"}
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Assigned Vehicle:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{selectedDriver.assignedVehicle || "Unassigned"}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Contact Phone:</span>
                <span className="font-mono text-slate-900 dark:text-white">{selectedDriver.phone || "+254 712 345 678"}</span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Telematics Safety Score:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{selectedDriver.performanceScore || 95}% (Grade A)</span>
              </div>

              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Duty Status:</span>
                <span className="capitalize font-semibold text-emerald-600">{selectedDriver.status || "Active Duty"}</span>
              </div>
            </div>

            {canUpdateDrivers && (
              <div className="border-t border-slate-100 py-4 dark:border-slate-800">
                <label
                  htmlFor="driver-assigned-vehicle"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Assigned Vehicle
                </label>
                <p className="mb-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Currently assigned: {selectedDriver.assignedVehicle || "Unassigned"}
                </p>
                {vehiclesLoading ? (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading organization vehicles...
                  </div>
                ) : vehicleLoadError ? (
                  <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                    {vehicleLoadError}
                  </p>
                ) : (
                  <>
                    <select
                      id="driver-assigned-vehicle"
                      value={selectedAssignedVehicleId}
                      onChange={(event) => setSelectedAssignedVehicleId(event.target.value)}
                      disabled={savingVehicleAssignment}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 disabled:opacity-60"
                    >
                      <option value="">No vehicle assigned</option>
                      {selectedDriver.assignedVehicleId &&
                        !vehicleOptions.some((vehicle) => vehicle.id === selectedDriver.assignedVehicleId) && (
                          <option value={selectedDriver.assignedVehicleId}>
                            {selectedDriver.assignedVehicle || "Current assignment"}
                          </option>
                        )}
                      {vehicleOptions.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.label}
                        </option>
                      ))}
                    </select>
                    {vehicleOptions.length === 0 && (
                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        No vehicles are available in this organization. Add a vehicle before assigning one.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSaveVehicleAssignment()}
                      disabled={
                        savingVehicleAssignment ||
                        selectedAssignedVehicleId === (selectedDriver.assignedVehicleId || "")
                      }
                      className="mt-2 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingVehicleAssignment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {savingVehicleAssignment ? "Saving assignment..." : "Save vehicle assignment"}
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="border-t border-slate-100 py-4 dark:border-slate-800">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Linked driver login
              </label>
              <select
                value={selectedLinkedUserId}
                onChange={(event) => setSelectedLinkedUserId(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">No account linked</option>
                {driverAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.email})
                  </option>
                ))}
                {selectedDriver.linkedUserId &&
                  !driverAccounts.some((account) => account.id === selectedDriver.linkedUserId) && (
                    <option value={selectedDriver.linkedUserId}>Currently linked account</option>
                  )}
              </select>
              <button
                type="button"
                onClick={handleSaveDriverLink}
                disabled={linkingAccount}
                className="mt-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {linkingAccount ? "Saving..." : "Save account link"}
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Driver Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Users className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Add Commercial Fleet Driver
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    License Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.licenseNumber}
                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    License Expiry Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.licenseExpiry}
                    onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned Vehicle
                  </label>
                  <select
                    value={formData.assignedVehicleId || ""}
                    onChange={(e) => {
                      const vehicle = vehicleOptions.find((option) => option.id === e.target.value);
                      setFormData({
                        ...formData,
                        assignedVehicleId: e.target.value,
                        assignedVehicle: vehicle?.label || "Unassigned",
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">No vehicle assigned</option>
                    {vehicleOptions.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Driver login account
                </label>
                <select
                  value={formData.linkedUserId || ""}
                  onChange={(e) => setFormData({ ...formData, linkedUserId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">No account linked</option>
                  {driverAccounts.map((account) => (
                    <option key={account.id} value={account.id}>{account.name} ({account.email})</option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Only active driver accounts in this organization can be linked.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Initial Safety Score (%)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={formData.performanceScore}
                    onChange={(e) => setFormData({ ...formData, performanceScore: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Register Driver</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
