import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const agentUpstream = process.env.AGENT_DEV_UPSTREAM;
    if (process.env.NODE_ENV !== "development" || !agentUpstream) return [];

    return [{
      source: "/__agent/chat",
      destination: new URL("/chat", agentUpstream).href,
    }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
    ],
  },
};

export default nextConfig;
