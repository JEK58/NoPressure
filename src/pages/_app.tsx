import { type AppType } from "next/app";
import PlausibleProvider from "next-plausible";

import { api } from "@/utils/api";

import "@/styles/globals.css";
const scriptProps = {
  defer: true,
  "data-domain": "no-pressure.app",
  "data-api": "/proxy/api/event",
};

const MyApp: AppType = ({ Component, pageProps }) => {
  return (
    <PlausibleProvider scriptProps={scriptProps}>
      <Component {...pageProps} />
    </PlausibleProvider>
  );
};

export default api.withTRPC(MyApp);
