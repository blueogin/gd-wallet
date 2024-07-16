"use client"

import { sendGAEvent } from "@next/third-parties/google"
import { useCallback } from "react"

import type { AnalyticsEvent } from "./types"

export function useAnalytics() {
  const identifyUser = useCallback((id: string) => {
    sendGAEvent("set", {
      user_id: id,
    })
  }, [])

  const captureEvent = useCallback((event: AnalyticsEvent) => {
    const { type, ...rest } = event
    sendGAEvent("event", type, { ...rest })
  }, [])

  const logout = useCallback(() => {
    sendGAEvent("set", {
      user_id: null,
    })
  }, [])

  return { identifyUser, captureEvent, logout }
}
