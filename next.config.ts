import type { NextConfig } from "next";
import { getApiConfig } from "./lib/env";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{
      source: "/api/:path*",
      destination: `${getApiConfig().baseUrl}/:path*`,
    }];
  },
};

export default nextConfig;
