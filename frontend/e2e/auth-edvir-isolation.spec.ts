import {
  expect,
  test,
  type APIResponse,
  type BrowserContext,
  type Page,
} from "@playwright/test";

test.describe.configure({ mode: "serial" });

const frontendUrl = process.env.FI360_E2E_FRONTEND_URL!;
const backendUrl = process.env.FI360_E2E_API_URL!;
const password = process.env.FI360_E2E_PASSWORD!;
const driverAEmail = process.env.FI360_E2E_DRIVER_A_EMAIL!;
const driverBEmail = process.env.FI360_E2E_DRIVER_B_EMAIL!;
const managerEmail = process.env.FI360_E2E_MANAGER_EMAIL!;
const driverAPlate = process.env.FI360_E2E_DRIVER_A_PLATE!;
const driverBPlate = process.env.FI360_E2E_DRIVER_B_PLATE!;
const driverAId = process.env.FI360_E2E_DRIVER_A_ID!;
const driverBId = process.env.FI360_E2E_DRIVER_B_ID!;
const driverAUserId = process.env.FI360_E2E_DRIVER_A_USER_ID!;
const driverBUserId = process.env.FI360_E2E_DRIVER_B_USER_ID!;
const foreignInspectionId = process.env.FI360_E2E_FOREIGN_INSPECTION_ID!;
const foreignReportNumber = process.env.FI360_E2E_FOREIGN_REPORT_NUMBER!;
const runId = process.env.FI360_E2E_RUN_ID!;

for (const [name, value] of Object.entries({
  frontendUrl,
  backendUrl,
  password,
  driverAEmail,
  driverBEmail,
  managerEmail,
  driverAPlate,
  driverBPlate,
  driverAId,
  driverBId,
  driverAUserId,
  driverBUserId,
  foreignInspectionId,
  foreignReportNumber,
  runId,
})) {
  if (!value) throw new Error(`Missing isolated browser E2E fixture value: ${name}`);
}

if (new URL(frontendUrl).hostname !== "127.0.0.1" || new URL(backendUrl).hostname !== "127.0.0.1") {
  throw new Error("Browser tests may only access loopback services.");
}

type CreatedInspection = {
  _id: string;
  reportNumber: string;
  vehiclePlate: string;
  vehicleId?: string;
  driverId?: string;
  inspectorName: string;
  defects: Array<{ _id: string; description: string; severity: string }>;
};

let driverAInspection: CreatedInspection;
let driverBInspection: CreatedInspection;
let consoleErrors: string[] = [];
let failedApiResponses: Array<{ url: string; status: number }> = [];

test.beforeEach(async ({ page }) => {
  consoleErrors = [];
  failedApiResponses = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(backendUrl) && response.status() >= 400) {
      failedApiResponses.push({
        url: new URL(response.url()).pathname,
        status: response.status(),
      });
    }
  });
});

test.afterEach(async ({ page }, testInfo) => {
  await testInfo.attach("browser-evidence.json", {
    body: JSON.stringify({ consoleErrors, failedApiResponses }, null, 2),
    contentType: "application/json",
  });
  await page.close().catch(() => undefined);
});

async function login(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: /Sign In to Workspace/ }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/);
}

async function logout(page: Page, accountName: string): Promise<void> {
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 10_000 });
  await page.getByRole("button", { name: new RegExp(accountName) }).click();
  await page.getByRole("button", { name: "Log Out of FI360" }).click();
}

function reportHeading(page: Page, reportNumber: string) {
  return page.getByRole("heading", { name: new RegExp(reportNumber) });
}

function reportCard(page: Page, reportNumber: string) {
  return page.locator("article").filter({ has: reportHeading(page, reportNumber) });
}

async function apiRequest(
  context: BrowserContext,
  method: "GET" | "POST" | "PATCH",
  path: string,
  data?: unknown
): Promise<APIResponse> {
  const response = await context.request.fetch(`${backendUrl}${path}`, {
    method,
    ...(data === undefined ? {} : { data }),
    ...(method === "GET" ? {} : { headers: { Origin: frontendUrl, "X-FI360-Request": "1" } }),
  });
  if (response.status() >= 400) {
    failedApiResponses.push({ url: path, status: response.status() });
  }
  return response;
}

async function submitInspection(page: Page, options: { defect?: boolean }): Promise<CreatedInspection> {
  const odometerField = page.getByLabel("Odometer (km)");
  const minimumOdometer = Number(await odometerField.getAttribute("min"));
  expect(Number.isFinite(minimumOdometer)).toBe(true);
  await odometerField.fill(String(Math.max(1001, minimumOdometer)));
  const passButtons = page.getByRole("button", { name: "OK", exact: true });
  for (let index = 0; index < await passButtons.count(); index += 1) {
    await passButtons.nth(index).click();
  }
  for (let index = 0; index < await passButtons.count(); index += 1) {
    await expect(passButtons.nth(index)).toHaveAttribute("aria-pressed", "true");
  }

  if (options.defect) {
    const brakeItem = page.getByText("Service brakes and parking brake", { exact: true })
      .locator("xpath=../../..");
    await brakeItem.getByRole("button", { name: "Needs attention" }).click();
    await page.getByLabel("Service brakes and parking brake defect description")
      .fill(`E2E critical brake defect ${runId}`);
  }

  if (options.defect) {
    const brakeItem = page.getByText("Service brakes and parking brake", { exact: true })
      .locator("xpath=../../..");
    await expect(brakeItem.getByRole("button", { name: "Needs attention" }))
      .toHaveAttribute("aria-pressed", "true");
  }
  const attestation = page.getByRole("checkbox", {
    name: "I completed this inspection and reported the vehicle condition accurately.",
  });
  await attestation.check();
  await expect(attestation).toBeChecked();

  const submitButton = page.getByRole("button", { name: "Submit pre-trip inspection" });
  await expect(submitButton).toBeEnabled();
  const [response] = await Promise.all([
    page.waitForResponse((candidate) =>
      candidate.url().endsWith("/api/drivers/me/inspections") &&
      candidate.request().method() === "POST"
    ),
    submitButton.click(),
  ]);
  expect(response.status()).toBe(201);
  const payload = await response.json() as { data: CreatedInspection };
  return payload.data;
}

test("Driver A submits a defect report and retains only their own vehicle/history after refresh and re-login", async ({
  page,
}) => {
  await login(page, driverAEmail);
  await expect(page).toHaveURL(/\/dashboard\/driver$/);
  await expect(page.getByText(`Assigned: ${driverAPlate}`)).toBeVisible();
  await expect(page.getByText(`E2E Driver A.`, { exact: false })).toBeVisible();

  driverAInspection = await submitInspection(page, { defect: true });
  expect(driverAInspection.vehiclePlate).toBe(driverAPlate);
  expect(driverAInspection.inspectorName).toBe("E2E Driver A");
  expect(driverAInspection.driverId).toBe(driverAId);
  expect(driverAInspection.defects).toHaveLength(1);
  expect(driverAInspection.defects[0]?.description).toBe(`E2E critical brake defect ${runId}`);

  await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
  await expect(reportCard(page, driverAInspection.reportNumber)).toContainText(driverAPlate);
  for (let refresh = 0; refresh < 2; refresh += 1) {
    await page.reload();
    await expect(page.getByText(`Assigned: ${driverAPlate}`)).toBeVisible();
    await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
    await expect(reportCard(page, driverAInspection.reportNumber)).toContainText(driverAPlate);
  }

  const historyResponse = await apiRequest(page.context(), "GET", "/api/drivers/me/inspections");
  expect(historyResponse.status()).toBe(200);
  const history = await historyResponse.json() as {
    data: { authenticatedUserId: string; inspections: CreatedInspection[] };
  };
  expect(history.data.authenticatedUserId).toBe(driverAUserId);
  expect(history.data.inspections.map((record) => record._id)).toContain(driverAInspection._id);
  expect(history.data.inspections.every((record) => record.driverId === driverAId)).toBe(true);

  await logout(page, "E2E Driver A");
  await expect(page).toHaveURL(/\/login$/);
  await expect(reportHeading(page, driverAInspection.reportNumber)).toHaveCount(0);
  await login(page, driverAEmail);
  await expect(page.getByText(`Assigned: ${driverAPlate}`)).toBeVisible();
  await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
  await expect(reportCard(page, driverAInspection.reportNumber)).toContainText(driverAPlate);
});

test("Driver B has an independent session and cannot read Driver A's inspection or defects", async ({
  page,
  browser,
}) => {
  expect(driverAInspection?._id).toBeTruthy();
  const unauthenticated = await browser.newContext();
  const unauthenticatedResponse = await apiRequest(
    unauthenticated,
    "GET",
    "/api/drivers/me/inspections"
  );
  expect(unauthenticatedResponse.status()).toBe(401);
  expect((await apiRequest(unauthenticated, "GET", "/api/inspections")).status()).toBe(401);
  await unauthenticated.close();

  await login(page, driverBEmail);
  await expect(page).toHaveURL(/\/dashboard\/driver$/);
  await expect(page.getByText(`Assigned: ${driverBPlate}`)).toBeVisible();
  await expect(reportHeading(page, driverAInspection.reportNumber)).toHaveCount(0);

  const ownHistoryResponse = await apiRequest(
    page.context(),
    "GET",
    `/api/drivers/me/inspections?driverId=${driverAId}`
  );
  expect(ownHistoryResponse.status()).toBe(200);
  const ownHistory = await ownHistoryResponse.json() as {
    data: { inspections: CreatedInspection[] };
  };
  expect(ownHistory.data.inspections.map((record) => record._id)).not.toContain(driverAInspection._id);
  expect(ownHistory.data.inspections.every((record) => record.driverId === driverBId)).toBe(true);

  const foreignInspection = await apiRequest(
    page.context(),
    "GET",
    `/api/inspections/${driverAInspection._id}`
  );
  const foreignDefect = await apiRequest(
    page.context(),
    "GET",
    `/api/inspections/${driverAInspection._id}/defects/${driverAInspection.defects[0]?._id}`
  );
  expect(foreignInspection.status()).toBe(404);
  expect(foreignDefect.status()).toBe(404);
  expect((await apiRequest(page.context(), "GET", "/api/inspections")).status()).toBe(403);

  driverBInspection = await submitInspection(page, { defect: false });
  expect(driverBInspection.vehiclePlate).toBe(driverBPlate);
  expect(driverBInspection.inspectorName).toBe("E2E Driver B");
  expect(driverBInspection.driverId).toBe(driverBId);
  await expect(reportHeading(page, driverBInspection.reportNumber)).toBeVisible();
  await page.reload();
  await expect(page.getByText(`Assigned: ${driverBPlate}`)).toBeVisible();
  await expect(reportHeading(page, driverBInspection.reportNumber)).toBeVisible();
  await expect(reportHeading(page, driverAInspection.reportNumber)).toHaveCount(0);
});

test("Fleet Manager sees same-organization reports and cannot read foreign-organization data", async ({ page }) => {
  expect(driverAInspection?._id).toBeTruthy();
  expect(driverBInspection?._id).toBeTruthy();

  await login(page, managerEmail);
  await page.goto("/dashboard/inspections");
  await expect(page.getByRole("heading", {
    name: "Inspection & Safety Compliance (eDVIR)",
  })).toBeVisible();

  const ownOrganizationResponse = await apiRequest(page.context(), "GET", "/api/inspections");
  expect(ownOrganizationResponse.status()).toBe(200);
  const ownOrganization = await ownOrganizationResponse.json() as {
    data: CreatedInspection[];
  };
  const records = ownOrganization.data;
  const managerDriverARecord = records.find((record) => record._id === driverAInspection._id);
  const managerDriverBRecord = records.find((record) => record._id === driverBInspection._id);
  expect(managerDriverARecord?.driverId).toBe(driverAId);
  expect(managerDriverARecord?.vehiclePlate).toBe(driverAPlate);
  expect(managerDriverBRecord?.driverId).toBe(driverBId);
  expect(managerDriverBRecord?.vehiclePlate).toBe(driverBPlate);
  expect(records.map((record) => record.reportNumber)).not.toContain(foreignReportNumber);
  await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
  await expect(reportHeading(page, driverBInspection.reportNumber)).toBeVisible();
  await expect(page.getByText(foreignReportNumber)).toHaveCount(0);

  const foreignInspection = await apiRequest(
    page.context(),
    "GET",
    `/api/inspections/${foreignInspectionId}`
  );
  expect(foreignInspection.status()).toBe(404);

  for (let refresh = 0; refresh < 2; refresh += 1) {
    await page.reload();
    await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
    await expect(reportHeading(page, driverBInspection.reportNumber)).toBeVisible();
    expect((await apiRequest(page.context(), "GET", "/api/auth/me")).status()).toBe(200);
  }

  const managerReportCard = page.locator("article").filter({ hasText: driverAInspection.reportNumber });
  await managerReportCard.getByRole("button", { name: "Review safety" }).click();
  await page.getByLabel("Vehicle safety decision").selectOption("out_of_service");
  await page.getByLabel("Review notes").fill("E2E initial safety review");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(reportCard(page, driverAInspection.reportNumber)).toContainText("E2E initial safety review");

  const blockedDispatch = await apiRequest(page.context(), "POST", "/api/transport", {
    vehiclePlate: driverAPlate,
    assignedDriver: "E2E Driver A",
    origin: "E2E depot",
    destination: "E2E service bay",
  });
  expect(blockedDispatch.status()).toBe(409);

  await managerReportCard.getByRole("button", { name: "Create work order" }).click();
  await expect(managerReportCard.getByRole("button", { name: "Work order linked" })).toBeVisible();
  const maintenanceResponse = await apiRequest(page.context(), "GET", "/api/maintenance");
  expect(maintenanceResponse.status()).toBe(200);
  const maintenance = await maintenanceResponse.json() as {
    data: Array<{ _id: string; sourceInspectionId?: string; status: string }>;
  };
  const workOrder = maintenance.data.find(
    (record) => record.sourceInspectionId === driverAInspection._id
  );
  expect(workOrder).toBeTruthy();

  const prematureClearance = await apiRequest(
    page.context(),
    "POST",
    `/api/inspections/${driverAInspection._id}/review`,
    {
      reviewedOutcome: "passed",
      safetyDecision: "available",
      defectUpdates: [{ defectId: driverAInspection.defects[0]?._id, status: "resolved" }],
    }
  );
  expect(prematureClearance.status()).toBe(409);

  const completedWorkOrder = await apiRequest(
    page.context(),
    "PATCH",
    `/api/maintenance/${workOrder!._id}`,
    { status: "completed", completedDate: new Date().toISOString() }
  );
  expect(completedWorkOrder.status()).toBe(200);

  await managerReportCard.getByRole("button", { name: "Review safety" }).click();
  await page.getByLabel("Assessed inspection outcome").selectOption("passed");
  await page.getByLabel("Vehicle safety decision").selectOption("available");
  await page.locator("select").filter({
    has: page.locator('option[value="resolved"]:not([disabled])'),
  }).selectOption("resolved");
  await page.getByLabel("Review notes").fill("E2E repair completed and safety verified");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(reportCard(page, driverAInspection.reportNumber))
    .toContainText("E2E repair completed and safety verified");

  const permittedDispatch = await apiRequest(page.context(), "POST", "/api/transport", {
    vehiclePlate: driverAPlate,
    assignedDriver: "E2E Driver A",
    origin: "E2E depot",
    destination: "E2E cleared route",
  });
  expect(permittedDispatch.status()).toBe(201);

  await logout(page, "E2E Fleet Manager");
  await expect(page).toHaveURL(/\/login$/);
  await login(page, managerEmail);
  await page.goto("/dashboard/inspections");
  await expect(reportHeading(page, driverAInspection.reportNumber)).toBeVisible();
});

test("shared tabs clear Driver A data when another tab authenticates Driver B", async ({ browser }) => {
  expect(driverAInspection?._id).toBeTruthy();
  const context = await browser.newContext();
  const firstTab = await context.newPage();
  const secondTab = await context.newPage();
  try {
    await login(firstTab, driverAEmail);
    await expect(firstTab.getByText(`Assigned: ${driverAPlate}`)).toBeVisible();
    await expect(reportHeading(firstTab, driverAInspection.reportNumber)).toBeVisible();

    await login(secondTab, driverBEmail);
    await expect(secondTab.getByText(`Assigned: ${driverBPlate}`)).toBeVisible();
    await expect(firstTab.getByText(`Assigned: ${driverBPlate}`)).toBeVisible();
    await expect(reportHeading(firstTab, driverAInspection.reportNumber)).toHaveCount(0);
    await expect(reportHeading(firstTab, driverBInspection.reportNumber)).toBeVisible();
    await expect(reportCard(firstTab, driverBInspection.reportNumber)).toContainText(driverBPlate);
  } finally {
    await context.close();
  }
});
