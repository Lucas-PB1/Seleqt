import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    authInterrupts: true,
  },
  serverExternalPackages: ["pg", "mssql", "mysql2"],
  output: "standalone",
};

export default nextConfig;
