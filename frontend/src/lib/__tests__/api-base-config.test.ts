import { describe, expect, it } from "vitest";
import { API_BASE_URL } from "../apiBase";
import { resolveApiBaseUrl } from "../apiBaseConfig";

const productionApiUrl = "https://api.fi360.example";

describe("API base URL deployment configuration", () => {
  it("keeps the Vitest API target on the configured loopback address", () => {
    expect(API_BASE_URL).toBe("http://127.0.0.1:5000");
    expect(API_BASE_URL).not.toBe(productionApiUrl);
  });

  it("uses the local loopback API by default in development", () => {
    expect(resolveApiBaseUrl({ nodeEnvironment: "development" }))
      .toBe("http://127.0.0.1:5000");
  });

  it("accepts an explicitly configured local development API", () => {
    expect(resolveApiBaseUrl({
      nodeEnvironment: "development",
      apiUrl: "http://localhost:5050/",
    })).toBe("http://localhost:5050");
  });

  it("rejects a missing API URL in a staging Preview build", () => {
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toThrow("NEXT_PUBLIC_API_URL must be configured");
  });

  it("rejects malformed or non-origin API URLs", () => {
    for (const apiUrl of ["not a url", "https://api.staging.example/path", "http://api.staging.example"]) {
      expect(() => resolveApiBaseUrl({
        nodeEnvironment: "production",
        deploymentEnvironment: "staging",
        apiUrl,
        productionApiUrl,
        stagingApiUrl: "https://api-staging.fi360.example",
      })).toThrow();
    }
  });

  it("rejects a Preview URL that points to the configured production API", () => {
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      apiUrl: productionApiUrl,
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toThrow("Staging builds must not use the production API.");
  });

  it("accepts an explicitly configured HTTPS staging API", () => {
    expect(resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      apiUrl: "https://api-staging.fi360.example",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toBe("https://api-staging.fi360.example");
  });

  it("accepts production only when the explicit API URL matches its production setting", () => {
    expect(resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "production",
      apiUrl: productionApiUrl,
      productionApiUrl,
    })).toBe(productionApiUrl);

    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "production",
      apiUrl: "https://api-staging.fi360.example",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toThrow("Production builds must use the explicitly configured production API.");
  });

  it("fails closed when a production build lacks an explicit deployment environment", () => {
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      apiUrl: productionApiUrl,
      productionApiUrl,
    })).toThrow("Set NEXT_PUBLIC_FI360_DEPLOYMENT_ENV");
  });

  it("validates the same explicit staging configuration used by Next build-time config", () => {
    expect(resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      apiUrl: "https://api-staging.fi360.example",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toBe("https://api-staging.fi360.example");
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toThrow("NEXT_PUBLIC_API_URL must be configured");
  });

  it("rejects a staging API URL that differs from its designated staging origin", () => {
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "production",
      deploymentEnvironment: "staging",
      apiUrl: "https://other-api.fi360.example",
      productionApiUrl,
      stagingApiUrl: "https://api-staging.fi360.example",
    })).toThrow("Staging builds must use the explicitly configured staging API.");
  });

  it("requires explicit loopback configuration in tests, preventing production fallback", () => {
    expect(resolveApiBaseUrl({
      nodeEnvironment: "test",
      deploymentEnvironment: "test",
      apiUrl: "http://127.0.0.1:5000",
    })).toBe("http://127.0.0.1:5000");
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "test",
      deploymentEnvironment: "test",
    })).toThrow("NEXT_PUBLIC_API_URL must be configured");
    expect(() => resolveApiBaseUrl({
      nodeEnvironment: "test",
      deploymentEnvironment: "test",
      apiUrl: productionApiUrl,
    })).toThrow("must use a local HTTP loopback address");
  });
});
