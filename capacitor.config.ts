import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.cpfivestar.accounts",
  appName: "CP Accounts",
  webDir: "out", // output of `next build`
  android: {
    allowMixedContent: false,
  },
};

export default config;
