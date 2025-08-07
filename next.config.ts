import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
  devIndicators: false,
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
  // Disable Fast Refresh console messages
  reactStrictMode: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error']
    } : false,
  },
};

export default nextConfig;
