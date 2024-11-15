// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/
import * as Sentry from "@sentry/nextjs"

import { config } from "./config"

Sentry.init({
  ...config.sentryConfig,
  ignoreErrors: ["Amplitude", "ipfs"],
  denyUrls: ["https://api2.amplitude.com/2/httpapi"],

  integrations: [
    Sentry.thirdPartyErrorFilterIntegration({
      filterKeys: ["goodwalletv2"],
      behaviour: "apply-tag-if-contains-third-party-frames",
    }),
    // Catches fetch errors
    Sentry.httpClientIntegration({
      failedRequestStatusCodes: [
        [400, 499],
        [500, 599],
      ],
    }),
    // Additional Replay configuration goes in here, for example:
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: true,
    }),
  ],
  sendDefaultPii: false,
})
