import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    authInterrupts: true,
  },
  serverExternalPackages: ["firebase-admin", "pg", "mssql", "mysql2"],
};

export default nextConfig;
