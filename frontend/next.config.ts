import type { NextConfig } from "next";
import { resolveApiBaseUrl } from "./src/lib/apiBaseConfig";

resolveApiBaseUrl({
  nodeEnvironment: process.env.NODE_ENV,
  deploymentEnvironment: process.env.NEXT_PUBLIC_FI360_DEPLOYMENT_ENV,
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  productionApiUrl: process.env.NEXT_PUBLIC_PRODUCTION_API_URL,
  stagingApiUrl: process.env.NEXT_PUBLIC_STAGING_API_URL,
});

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
