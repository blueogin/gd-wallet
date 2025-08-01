import {
  captureRequestError,
  captureRouterTransitionStart,
  httpClientIntegration,
  init,
  replayIntegration,
} from "@sentry/nextjs"

import { config } from "./config"

init({
  ...config.sentryConfig,
  ignoreErrors: ["Amplitude", "ipfs"],
  denyUrls: ["https://api2.amplitude.com/2/httpapi"],

  integrations: [
    // Catches fetch errors
    httpClientIntegration({
      failedRequestStatusCodes: [
        [400, 499],
        [500, 599],
      ],
    }),
    // Additional Replay configuration goes in here, for example:
    replayIntegration({
      maskAllText: false,
      blockAllMedia: true,
    }),
  ],
  sendDefaultPii: false,
})

export const onRouterTransitionStart = captureRouterTransitionStart

export const onRequestError = captureRequestError
