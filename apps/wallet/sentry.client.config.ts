// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/
import {
  init as SentryInit,
  captureConsoleIntegration,
  httpClientIntegration,
  replayIntegration,
} from "@sentry/nextjs"

import { config } from "./config"

SentryInit({
  ...config.sentryConfig,
  ignoreErrors: ["Amplitude", "ipfs"],

  integrations: [
    // Catches fetch errors
    httpClientIntegration({
      failedRequestStatusCodes: [
        [400, 499],
        [500, 599],
      ],
    }),
    replayIntegration({
      maskAllText: false,
      blockAllMedia: true,
    }),
    // Catpures console output
    captureConsoleIntegration({
      levels: ["error"],
    }),
  ],

  // This option is required for capturing headers and cookies.
  sendDefaultPii: true,
})
