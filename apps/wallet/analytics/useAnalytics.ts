"use client"

import { init, reset, setUserId, track } from "@amplitude/analytics-browser"
import { sendGAEvent } from "@next/third-parties/google"
import { useCallback } from "react"

import type { AnalyticsEvent } from "./types"
import { config } from "@/config"

const amplitudeApiKey = config.amplitudeConfig.apiKey
const gaId = config.googleAnalyticsConfig.id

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
    gaId &&
      sendGAEvent("set", {
        user_id: id,
      })
  }, [])

  const captureEvent = useCallback((event: AnalyticsEvent) => {
    const { type, ...rest } = event
    amplitudeApiKey && track(type, { ...rest })
    gaId && sendGAEvent("event", type, { ...rest })
  }, [])

  const logout = useCallback(() => {
    amplitudeApiKey && reset()
    gaId &&
      sendGAEvent("set", {
        user_id: null,
      })
  }, [])

  return { identifyUser, captureEvent, logout }
}
