import type { NextConfig } from "next";
import {
  AI_ASSISTANT_ENABLED,
  APP_HOME_PATH,
  COVER_LETTERS_ENABLED,
  DASHBOARD_ENABLED,
} from "./src/lib/constants/features";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // `/cvs/new` is unreliable next to `/cvs/[id]/edit` across route groups
        // (Turbopack often serves a soft 404). Canonical create route is `/create-cv`.
        source: "/cvs/new",
        destination: "/create-cv",
        permanent: false,
      },
      ...(DASHBOARD_ENABLED
        ? []
        : [
            {
              source: "/dashboard",
              destination: APP_HOME_PATH,
              permanent: false,
            },
          ]),
      ...(AI_ASSISTANT_ENABLED
        ? []
        : [
            {
              source: "/ai-assistant",
              destination: APP_HOME_PATH,
              permanent: false,
            },
          ]),
      ...(COVER_LETTERS_ENABLED
        ? []
        : [
            {
              source: "/cover-letters",
              destination: APP_HOME_PATH,
              permanent: false,
            },
            {
              source: "/cover-letter",
              destination: APP_HOME_PATH,
              permanent: false,
            },
            {
              source: "/cover-letter/:path*",
              destination: APP_HOME_PATH,
              permanent: false,
            },
          ]),
      {
        source: "/settings/ai",
        destination: "/settings",
        permanent: false,
      },
      {
        source: "/settings/cv",
        destination: "/settings",
        permanent: false,
      },
      {
        source: "/settings/notifications",
        destination: "/settings",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
