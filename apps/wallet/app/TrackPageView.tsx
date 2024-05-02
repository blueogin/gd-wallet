"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"

//PostHogs build in pageview tracking doesn't work for next.js
//See https://posthog.com/docs/libraries/next-js
export default function PageView() {
  const pathname = usePathname()
  const { captureEvent } = useAnalytics()
  // Track pageviews
  useEffect(() => {
    if (pathname && captureEvent) {
      //Remove access token when redirecting to Welcome/auth
      const url = window.origin + pathname.split("#")[0]
      captureEvent({ type: AnalyticsEventTypes.PageView, $current_url: url })
    }
  }, [pathname, captureEvent])

  return null
}
