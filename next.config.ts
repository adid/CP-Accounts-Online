import type { NextConfig } from "next";

// Stop the build if the script address is missing, instead of publishing a site that cannot log in.
const scriptUrl = process.env.NEXT_PUBLIC_SCRIPT_URL?.trim() ?? "";
if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(scriptUrl)) {
  throw new Error(`NEXT_PUBLIC_SCRIPT_URL must be your Apps Script address ending in /exec. Got: "${scriptUrl}"`);
}

const nextConfig: NextConfig = {
  // Plain static files, served by Cloudflare.
  output: "export",
  // /sales/ -> out/sales/index.html
  trailingSlash: true,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_SCRIPT_URL: scriptUrl,
    // Only a placeholder that the screens expect, not a real website.
    NEXT_PUBLIC_API_URL: "http://local/api",
  },
};

export default nextConfig;