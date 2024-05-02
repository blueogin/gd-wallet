"use client"

import { PostHogContext } from "posthog-js/react"
import { useCallback, useContext } from "react"

import type { AnalyticsEvent } from "./types"

export function useAnalytics() {
  const { client } = useContext(PostHogContext)

  const identifyUser = useCallback(
    (id: string) => {
      client.identify(id)
    },
    [client],
  )

  const captureEvent = useCallback(
    (event: AnalyticsEvent) => {
      const { type, ...rest } = event

      client.capture(type, rest)
    },
    [client],
  )

  const logout = useCallback(() => {
    client.reset()
  }, [client])

  return { identifyUser, captureEvent, logout }
}
