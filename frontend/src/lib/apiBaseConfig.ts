const LOCAL_API_URL = "http://127.0.0.1:5000";

export interface ApiBaseConfiguration {
  nodeEnvironment?: string;
  deploymentEnvironment?: string;
  apiUrl?: string;
  productionApiUrl?: string;
  stagingApiUrl?: string;
}

function parseOrigin(value: string | undefined, label: string): URL {
  if (!value || value.trim() !== value) {
    throw new Error(`${label} must be configured as an API origin.`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid API origin.`);
  }

  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${label} must contain only an HTTP(S) origin.`);
  }
  return url;
}

function requireLoopbackApi(value: string | undefined, label: string): string {
  const url = parseOrigin(value, label);
  if (
    url.protocol !== "http:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
  ) {
    throw new Error(`${label} must use a local HTTP loopback address.`);
  }
  return url.origin;
}

export function resolveApiBaseUrl(configuration: ApiBaseConfiguration): string {
  const {
    nodeEnvironment,
    deploymentEnvironment,
    apiUrl,
    productionApiUrl,
    stagingApiUrl,
  } = configuration;

  if (nodeEnvironment === "development") {
    if (deploymentEnvironment && deploymentEnvironment !== "development") {
      throw new Error("Development builds must use the development API environment.");
    }
    return apiUrl
      ? requireLoopbackApi(apiUrl, "NEXT_PUBLIC_API_URL")
      : LOCAL_API_URL;
  }

  if (nodeEnvironment === "test") {
    if (deploymentEnvironment && deploymentEnvironment !== "test") {
      throw new Error("Test builds must use the test API environment.");
    }
    return requireLoopbackApi(apiUrl, "NEXT_PUBLIC_API_URL");
  }

  if (nodeEnvironment && nodeEnvironment !== "production") {
    throw new Error("The frontend API deployment environment is unsupported.");
  }
  if (deploymentEnvironment !== "production" && deploymentEnvironment !== "staging") {
    throw new Error(
      "Set NEXT_PUBLIC_FI360_DEPLOYMENT_ENV to 'production' or 'staging' for deployed builds."
    );
  }

  const configuredApiUrl = parseOrigin(apiUrl, "NEXT_PUBLIC_API_URL");
  const configuredProductionApiUrl = parseOrigin(
    productionApiUrl,
    "NEXT_PUBLIC_PRODUCTION_API_URL"
  );
  if (
    configuredApiUrl.protocol !== "https:" ||
    configuredProductionApiUrl.protocol !== "https:"
  ) {
    throw new Error("Deployed API origins must use HTTPS.");
  }

  if (deploymentEnvironment === "production") {
    if (configuredApiUrl.origin !== configuredProductionApiUrl.origin) {
      throw new Error("Production builds must use the explicitly configured production API.");
    }
    return configuredProductionApiUrl.origin;
  }

  const configuredStagingApiUrl = parseOrigin(
    stagingApiUrl,
    "NEXT_PUBLIC_STAGING_API_URL"
  );
  if (configuredStagingApiUrl.protocol !== "https:") {
    throw new Error("Deployed API origins must use HTTPS.");
  }
  if (
    configuredStagingApiUrl.origin === configuredProductionApiUrl.origin ||
    configuredApiUrl.origin === configuredProductionApiUrl.origin
  ) {
    throw new Error("Staging builds must not use the production API.");
  }
  if (configuredApiUrl.origin !== configuredStagingApiUrl.origin) {
    throw new Error("Staging builds must use the explicitly configured staging API.");
  }
  return configuredStagingApiUrl.origin;
}
