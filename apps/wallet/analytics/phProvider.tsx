"use client"

import posthog from "posthog-js"
import { PostHogProvider } from "posthog-js/react"

import { config } from "../config"

//From https://posthog.com/docs/libraries/next-js
if (typeof window !== "undefined") {
  posthog.init(config.posthog.apiKey, {
    api_host: "https://eu.posthog.com",
    persistence: "localStorage",
    disable_cookie: true,
    disable_session_recording: true,
    mask_all_text: true,
    //This option doesn't work well in next.js so We capture pageviews manually in TrackPageView.tsx
    capture_pageview: false,
    autocapture: false,
  })
}

export function PHProvider({ children }: { children: React.ReactNode }) {
  return <PostHogProvider client={posthog}>{children}</PostHogProvider>
}
