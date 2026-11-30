import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@libsql/client"],
  webpack: (config, { isServer }) => {
    if (isServer) config.externals.push("node:sqlite")
    return config
  },
}

export default nextConfig
