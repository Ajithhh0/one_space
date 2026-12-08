import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server Function args (including raw passwords in auth actions) are
  // otherwise printed to the terminal on every call in dev.
  logging: {
    serverFunctions: false,
  },
};

export default nextConfig;
