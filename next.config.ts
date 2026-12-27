import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is packaged into the Android APK as plain static files (no Node server on the tablet).
  output: "export",
  // /sales/ -> out/sales/index.html : works when served from the APK's local web server
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
