import { track } from "@amplitude/analytics-browser"
import { sendGAEvent } from "@next/third-parties/google"

import { AnalyticsEventTypes } from "@/analytics/types"

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: Array<string>
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed"
    platform: string
  }>
  prompt(): Promise<void>
}

//Note beforeinstallprompt doesn't fire, if the PWA is already installed
export let installPrompt: BeforeInstallPromptEvent | undefined = undefined
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault()
  installPrompt = event as BeforeInstallPromptEvent
})

window.addEventListener("appinstalled", () => {
  track(AnalyticsEventTypes.AppInstalled)
  sendGAEvent("event", AnalyticsEventTypes.AppInstalled)
})
