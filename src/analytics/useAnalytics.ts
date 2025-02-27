"use client"

import {
  Identify,
  identify,
  init,
  reset,
  setUserId,
  track,
} from "@amplitude/analytics-browser"

import type { AnalyticsEvent } from "./types"
import { config } from "@/config"

const amplitudeApiKey = config.amplitudeConfig.apiKey

if (amplitudeApiKey) {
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
}

export const identifyUser = (id: string) => {
  if (amplitudeApiKey) {
    setUserId(id)
  }
}

export const captureEvent = (event: AnalyticsEvent) => {
  const { type, ...rest } = event
  if (amplitudeApiKey) {
    track(type, { ...rest })
  }
}

export const updateNetWorth = (netWorth: number) => {
  if (amplitudeApiKey) {
    const netWorthIdentifier = new Identify()
    netWorthIdentifier.set("valueUsd", netWorth)
    identify(netWorthIdentifier)
    // https://amplitude.com/docs/sdks/analytics/browser/browser-sdk-2#user-properties
  }
}

export const logout = () => {
  if (amplitudeApiKey) {
    reset()
  }
}

export function useAnalytics() {
  return { identifyUser, captureEvent, updateNetWorth, logout }
}
