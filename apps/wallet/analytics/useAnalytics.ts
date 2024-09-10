"use client"

import { init, reset, setUserId, track } from "@amplitude/analytics-browser"

import type { AnalyticsEvent } from "./types"
import { config } from "@/config"

const amplitudeApiKey = config.amplitudeConfig.apiKey

amplitudeApiKey &&
  init(amplitudeApiKey, undefined, {
    identityStorage: "none",
    logLevel: 0,
    autocapture: {
      attribution: false,
      sessions: true,
      pageViews: {
        trackHistoryChanges: "pathOnly",
      },
    },
  })

export const identifyUser = (id: string) => {
  amplitudeApiKey && setUserId(id)
}

export const captureEvent = (event: AnalyticsEvent) => {
  const { type, ...rest } = event
  amplitudeApiKey && track(type, { ...rest })
}

export const logout = () => {
  amplitudeApiKey && reset()
}

export function useAnalytics() {
  return { identifyUser, captureEvent, logout }
}
