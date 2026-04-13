import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["whatsapp-web.js", "puppeteer", "puppeteer-core", "better-sqlite3", "bcryptjs"],
};

export default nextConfig;
