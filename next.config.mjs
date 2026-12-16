import { withSentryConfig } from "@sentry/nextjs/config";
import { withPlausibleProxy } from "next-plausible";
import { env } from "./src/env.mjs";

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  // Bundle the proxy settings into Plausible on the server and transpile SuperJSON for Jest.
  transpilePackages: ["next-plausible", "superjson", "copy-anything"],
  i18n: {
    locales: ["en"],
    defaultLocale: "en",
  },
};

// Keep the existing domain-based tracker and its first-party proxy paths.
const configWithPlausible = withPlausibleProxy({
  src: env.NEXT_PUBLIC_PLAUSIBLE_URL
    ? new URL("/js/plausible.js", env.NEXT_PUBLIC_PLAUSIBLE_URL).href
    : "https://plausible.io/js/script.js",
  apiPath: "/proxy/api/event",
})(config);

export default withSentryConfig(configWithPlausible, {
  org: "stephan-schoepe",
  project: "no-pressure",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
  sourcemaps: { delete: true },
  bundleSizeOptimizations: { excludeDebugStatements: true },
  webpack: { automaticVercelMonitors: true },
});
