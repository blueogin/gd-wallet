"use client"

import { init, reset, setUserId, track } from "@amplitude/analytics-browser"
import { useCallback } from "react"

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

export function useAnalytics() {
  const identifyUser = useCallback((id: string) => {
    amplitudeApiKey && setUserId(id)
  }, [])

  const captureEvent = useCallback((event: AnalyticsEvent) => {
    const { type, ...rest } = event
    amplitudeApiKey && track(type, { ...rest })
  }, [])

  const logout = useCallback(() => {
    amplitudeApiKey && reset()
  }, [])

  return { identifyUser, captureEvent, logout }
}
