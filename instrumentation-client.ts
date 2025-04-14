import * as Sentry from "@sentry/nextjs"

import { config } from "./config"

Sentry.init({
  ...config.sentryConfig,
  ignoreErrors: ["Amplitude", "ipfs"],
  denyUrls: ["https://api2.amplitude.com/2/httpapi"],

  integrations: [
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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart

export const onRequestError = Sentry.captureRequestError
