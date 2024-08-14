"use client"

import { sendGAEvent } from "@next/third-parties/google"
import { useCallback, useContext } from "react"

import type { AnalyticsEvent } from "./types"
import { AmplitudeContext } from "@/context/AmplitudeContext"

export function useAnalytics() {
  const { track, setUserId, reset } = useContext(AmplitudeContext)

  const identifyUser = useCallback((id: string) => {
    setUserId(id)
    sendGAEvent("set", {
      user_id: id,
    })
  }, [])

  const captureEvent = useCallback((event: AnalyticsEvent) => {
    const { type, ...rest } = event
    track(type, { ...rest })
    sendGAEvent("event", type, { ...rest })
  }, [])

  const logout = useCallback(() => {
    reset()
    sendGAEvent("set", {
      user_id: null,
    })
  }, [])

  return { identifyUser, captureEvent, logout }
}
