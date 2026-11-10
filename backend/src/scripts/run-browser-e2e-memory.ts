import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const HOST = "127.0.0.1";
const DATABASE_NAME = "fi360_browser_e2e_test";
const MONGODB_VERSION = "7.0.14";
const REPOSITORY_ROOT = resolve(process.cwd(), "..");
const FRONTEND_DIRECTORY = resolve(REPOSITORY_ROOT, "frontend");

function assertSafeUri(uri: string): void {
  const parsed = new URL(uri);
  if (
    parsed.protocol !== "mongodb:" ||
    parsed.hostname !== HOST ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== `/${DATABASE_NAME}` ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error("Browser E2E refused an unverified database identity.");
  }
}

async function findAvailablePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, HOST, resolveListen);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not reserve a local test-service port.");
  }
  const { port } = address;
  await new Promise<void>((resolveClose, reject) => {
    server.close((error) => error ? reject(error) : resolveClose());
  });
  return port;
}

function startProcess(
  executable: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv
): ChildProcess {
  const child = spawn(executable, args, {
    cwd,
    env,
    stdio: "inherit",
    windowsHide: true,
  });
  child.once("error", (error) => {
    console.error(`A local E2E process could not start: ${error.message}`);
  });
  return child;
}

async function waitForHttp(
  url: string,
  child: ChildProcess | undefined,
  description: string
): Promise<void> {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (child && (child.exitCode !== null || child.signalCode !== null)) {
      throw new Error(`${description} exited before becoming ready.`);
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The service may still be starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 500));
  }
  throw new Error(`${description} did not become ready in time.`);
}

async function stopChild(child: ChildProcess | undefined): Promise<void> {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise<void>((resolveExit) => child.once("exit", () => resolveExit()));
  child.kill("SIGTERM");
  await Promise.race([exited, new Promise((resolveDelay) => setTimeout(resolveDelay, 3_000))]);
  if (child.exitCode === null && child.signalCode === null && child.pid) {
    child.kill("SIGKILL");
    await Promise.race([exited, new Promise((resolveDelay) => setTimeout(resolveDelay, 1_000))]);
  }
}

async function run(): Promise<void> {
  if (process.env.NODE_ENV?.toLowerCase() === "production") {
    throw new Error("Browser E2E cannot run when NODE_ENV is production.");
  }
  if (process.env.MONGODB_URI) {
    throw new Error(
      "Browser E2E refuses an ambient MONGODB_URI. Unset it; this runner creates its own isolated in-memory database."
    );
  }
  if (process.env.NEXT_PUBLIC_API_URL) {
    throw new Error(
      "Browser E2E refuses an ambient NEXT_PUBLIC_API_URL. Unset it to prevent requests to a non-test API."
    );
  }

  const previousDownloadDirectory = process.env.MONGOMS_DOWNLOAD_DIR;
  const previousSystemBinary = process.env.MONGOMS_SYSTEM_BINARY;
  let mongo: MongoMemoryServer | undefined;
  let backendServer: import("node:http").Server | undefined;
  let frontendProcess: ChildProcess | undefined;
  let testProcess: ChildProcess | undefined;
  let disconnectDB: (() => Promise<void>) | undefined;

  delete process.env.MONGOMS_DOWNLOAD_DIR;
  delete process.env.MONGOMS_SYSTEM_BINARY;

  try {
    mongo = await MongoMemoryServer.create({
      binary: { version: MONGODB_VERSION },
      instance: { dbName: DATABASE_NAME, ip: HOST },
    });
    const databaseUri = mongo.getUri(DATABASE_NAME);
    assertSafeUri(databaseUri);

    const backendPort = await findAvailablePort();
    const frontendPort = await findAvailablePort();
    const frontendUrl = `http://${HOST}:${frontendPort}`;
    const backendUrl = `http://${HOST}:${backendPort}`;
    const runId = randomUUID().slice(0, 8).toUpperCase();
    const password = `FI360E2e!${randomBytes(32).toString("base64url")}`;
    const fixtureEnv: NodeJS.ProcessEnv = {
      FI360_E2E_DRIVER_A_EMAIL: `e2e-driver-a-${runId.toLowerCase()}@fi360.test`,
      FI360_E2E_DRIVER_B_EMAIL: `e2e-driver-b-${runId.toLowerCase()}@fi360.test`,
      FI360_E2E_MANAGER_EMAIL: `e2e-manager-${runId.toLowerCase()}@fi360.test`,
      FI360_E2E_PASSWORD: password,
      FI360_E2E_RUN_ID: runId,
    };

    process.env.NODE_ENV = "test";
    process.env.MONGODB_URI = databaseUri;
    process.env.JWT_SECRET = randomBytes(48).toString("hex");
    process.env.JWT_EXPIRES_IN = "1h";
    process.env.PORT = backendPort.toString();
    process.env.FRONTEND_URL = frontendUrl;

    const { connectDB, disconnectDB: disconnect } = await import("../config/db");
    disconnectDB = disconnect;
    await connectDB();

    const {
      Organization,
    } = await import("../modules/organization/organization.model");
    const { User } = await import("../modules/auth/user.model");
    const { Vehicle } = await import("../modules/vehicle/vehicle.model");
    const { Driver } = await import("../modules/drivers/driver.model");
    const { Inspection } = await import("../modules/inspections/inspection.model");
    const { default: app } = await import("../server");
    const { AuthSession } = await import("../modules/auth/auth-session.model");
    await Promise.all([Organization, User, Vehicle, Driver, Inspection, AuthSession].map(
      (model) => model.countDocuments()
    )).then((counts) => {
      if (counts.some((count) => count !== 0)) {
        throw new Error("Fresh browser E2E database was not empty; refusing fixture setup.");
      }
    });

    const organization = await Organization.create({
      name: `FI360 Browser E2E ${runId}`,
      slug: `fi360-browser-e2e-${runId.toLowerCase()}`,
      plan: "pro",
      enabledModules: ["vehicles", "drivers", "maintenance", "fuel", "telematics", "ai"],
    });
    const manager = await User.create({
      email: fixtureEnv.FI360_E2E_MANAGER_EMAIL,
      password,
      name: "E2E Fleet Manager",
      role: "fleet_manager",
      organizationId: organization._id,
      organizationName: organization.name,
      status: "active",
    });
    const driverAUser = await User.create({
      email: fixtureEnv.FI360_E2E_DRIVER_A_EMAIL,
      password,
      name: "E2E Driver A",
      role: "driver",
      organizationId: organization._id,
      organizationName: organization.name,
      status: "active",
    });
    const driverBUser = await User.create({
      email: fixtureEnv.FI360_E2E_DRIVER_B_EMAIL,
      password,
      name: "E2E Driver B",
      role: "driver",
      organizationId: organization._id,
      organizationName: organization.name,
      status: "active",
    });
    const vehicleA = await Vehicle.create({
      vin: `E2E${runId}A00000000001`,
      plateNumber: `E2E-A-${runId}`,
      make: "E2E Motors",
      model: "Isolation A",
      year: 2025,
      type: "truck",
      status: "active",
      organizationId: organization._id,
      telematicsData: { odometerKm: 1000, fuelLevelPercent: 70, engineHours: 100, currentSpeedKmh: 0 },
    });
    const vehicleB = await Vehicle.create({
      vin: `E2E${runId}B00000000002`,
      plateNumber: `E2E-B-${runId}`,
      make: "E2E Motors",
      model: "Isolation B",
      year: 2025,
      type: "truck",
      status: "active",
      organizationId: organization._id,
      telematicsData: { odometerKm: 2000, fuelLevelPercent: 80, engineHours: 200, currentSpeedKmh: 0 },
    });
    const driverA = await Driver.create({
      fullName: driverAUser.name,
      licenseNumber: `E2E-A-${runId}`,
      licenseClass: "Class A",
      licenseExpiry: "2030-12-31",
      phone: "+254700000101",
      status: "active",
      performanceScore: 90,
      assignedVehicleId: vehicleA._id,
      linkedUserId: driverAUser._id,
      organizationId: organization._id,
    });
    const driverB = await Driver.create({
      fullName: driverBUser.name,
      licenseNumber: `E2E-B-${runId}`,
      licenseClass: "Class A",
      licenseExpiry: "2030-12-31",
      phone: "+254700000102",
      status: "active",
      performanceScore: 90,
      assignedVehicleId: vehicleB._id,
      linkedUserId: driverBUser._id,
      organizationId: organization._id,
    });

    const foreignOrganization = await Organization.create({
      name: `FI360 Browser E2E Foreign ${runId}`,
      slug: `fi360-browser-e2e-foreign-${runId.toLowerCase()}`,
      plan: "pro",
      enabledModules: ["vehicles", "drivers", "maintenance"],
    });
    const foreignVehicle = await Vehicle.create({
      vin: `E2E${runId}F00000000003`,
      plateNumber: `E2E-F-${runId}`,
      make: "E2E Motors",
      model: "Foreign Sentinel",
      year: 2025,
      type: "truck",
      status: "active",
      organizationId: foreignOrganization._id,
      telematicsData: { odometerKm: 3000, fuelLevelPercent: 60, engineHours: 300, currentSpeedKmh: 0 },
    });
    const foreignInspection = await Inspection.create({
      organizationId: foreignOrganization._id,
      reportNumber: `E2E-FOREIGN-${runId}`,
      vehiclePlate: foreignVehicle.plateNumber,
      vehicleId: foreignVehicle._id,
      inspectorName: "E2E Foreign Sentinel",
      type: "pre_trip",
      outcome: "passed",
      defectsSummary: "E2E tenant boundary sentinel",
      date: new Date().toISOString(),
    });

    process.env.FI360_E2E_DRIVER_A_PLATE = vehicleA.plateNumber;
    process.env.FI360_E2E_DRIVER_B_PLATE = vehicleB.plateNumber;
    process.env.FI360_E2E_DRIVER_A_ID = driverA._id!.toString();
    process.env.FI360_E2E_DRIVER_B_ID = driverB._id!.toString();
    process.env.FI360_E2E_DRIVER_A_USER_ID = driverAUser._id.toString();
    process.env.FI360_E2E_DRIVER_B_USER_ID = driverBUser._id.toString();
    process.env.FI360_E2E_MANAGER_ID = manager._id.toString();
    process.env.FI360_E2E_FOREIGN_INSPECTION_ID = foreignInspection._id.toString();
    process.env.FI360_E2E_FOREIGN_REPORT_NUMBER = foreignInspection.reportNumber;
    process.env.FI360_E2E_FRONTEND_URL = frontendUrl;
    process.env.FI360_E2E_BACKEND_URL = backendUrl;

    const { AuthSession: SessionModel } = await import("../modules/auth/auth-session.model");
    await SessionModel.createIndexes();
    await Driver.createIndexes();
    backendServer = app.listen(backendPort, HOST);
    await new Promise<void>((resolveListen, reject) => {
      backendServer!.once("listening", resolveListen);
      backendServer!.once("error", reject);
    });

    const frontendEnv: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: "development",
      NEXT_PUBLIC_API_URL: backendUrl,
      PORT: frontendPort.toString(),
      HOSTNAME: HOST,
    };
    for (const key of [
      "MONGODB_URI",
      "JWT_SECRET",
      "JWT_EXPIRES_IN",
      "FI360_E2E_DRIVER_A_EMAIL",
      "FI360_E2E_DRIVER_B_EMAIL",
      "FI360_E2E_MANAGER_EMAIL",
      "FI360_E2E_PASSWORD",
      "FI360_E2E_RUN_ID",
      "FI360_E2E_DRIVER_A_PLATE",
      "FI360_E2E_DRIVER_B_PLATE",
      "FI360_E2E_DRIVER_A_ID",
      "FI360_E2E_DRIVER_B_ID",
      "FI360_E2E_DRIVER_A_USER_ID",
      "FI360_E2E_DRIVER_B_USER_ID",
      "FI360_E2E_MANAGER_ID",
      "FI360_E2E_FOREIGN_INSPECTION_ID",
      "FI360_E2E_FOREIGN_REPORT_NUMBER",
      "FI360_E2E_BACKEND_URL",
      "NEXT_PUBLIC_FI360_DEPLOYMENT_ENV",
      "NEXT_PUBLIC_PRODUCTION_API_URL",
      "NEXT_PUBLIC_STAGING_API_URL",
    ]) {
      delete frontendEnv[key];
    }
    const nextCli = resolve(FRONTEND_DIRECTORY, "node_modules", "next", "dist", "bin", "next");
    frontendProcess = startProcess(
      process.execPath,
      [nextCli, "dev", "--hostname", HOST, "--port", frontendPort.toString()],
      FRONTEND_DIRECTORY,
      frontendEnv
    );

    await waitForHttp(`${backendUrl}/api/health`, undefined, "The isolated backend");
    const health = await fetch(`${backendUrl}/api/health`);
    const healthData = await health.json() as { database?: string };
    if (!health.ok || healthData.database !== "connected") {
      throw new Error("The isolated backend did not confirm its database connection.");
    }
    await waitForHttp(`${frontendUrl}/login`, frontendProcess, "The local frontend");

    const playwrightCli = resolve(FRONTEND_DIRECTORY, "node_modules", "@playwright", "test", "cli.js");
    testProcess = startProcess(
      process.execPath,
      [playwrightCli, "test", "--config=playwright.config.ts"],
      FRONTEND_DIRECTORY,
      {
        ...frontendEnv,
        ...fixtureEnv,
        FI360_E2E_DRIVER_A_PLATE: process.env.FI360_E2E_DRIVER_A_PLATE,
        FI360_E2E_DRIVER_B_PLATE: process.env.FI360_E2E_DRIVER_B_PLATE,
        FI360_E2E_DRIVER_A_ID: process.env.FI360_E2E_DRIVER_A_ID,
        FI360_E2E_DRIVER_B_ID: process.env.FI360_E2E_DRIVER_B_ID,
        FI360_E2E_DRIVER_A_USER_ID: process.env.FI360_E2E_DRIVER_A_USER_ID,
        FI360_E2E_DRIVER_B_USER_ID: process.env.FI360_E2E_DRIVER_B_USER_ID,
        FI360_E2E_MANAGER_ID: process.env.FI360_E2E_MANAGER_ID,
        FI360_E2E_FOREIGN_INSPECTION_ID: process.env.FI360_E2E_FOREIGN_INSPECTION_ID,
        FI360_E2E_FOREIGN_REPORT_NUMBER: process.env.FI360_E2E_FOREIGN_REPORT_NUMBER,
        FI360_E2E_RUN_ID: runId,
        FI360_E2E_FRONTEND_URL: frontendUrl,
        FI360_E2E_API_URL: backendUrl,
      }
    );
    const testExitCode = await new Promise<number>((resolveExit, reject) => {
      testProcess!.once("error", reject);
      testProcess!.once("close", (code) => resolveExit(code ?? 1));
    });
    if (testExitCode !== 0) {
      throw new Error(`Playwright exited with code ${testExitCode}.`);
    }
  } finally {
    await stopChild(testProcess);
    await stopChild(frontendProcess);
    if (backendServer?.listening) {
      await new Promise<void>((resolveClose) => backendServer!.close(() => resolveClose()));
    }
    if (disconnectDB) await disconnectDB();
    if (mongo) await mongo.stop();
    if (previousDownloadDirectory === undefined) delete process.env.MONGOMS_DOWNLOAD_DIR;
    else process.env.MONGOMS_DOWNLOAD_DIR = previousDownloadDirectory;
    if (previousSystemBinary === undefined) delete process.env.MONGOMS_SYSTEM_BINARY;
    else process.env.MONGOMS_SYSTEM_BINARY = previousSystemBinary;
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Isolated browser E2E setup failed.");
  process.exitCode = 1;
});
