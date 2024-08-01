"use client"

import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"

import { useTranslation } from "translations"

import { dialogStore, openDialog } from "@/ui/dialog/dialogStore"
import { installPrompt } from "@/utils/pwa"

export default function InstallApp() {
  const { translations } = useTranslation()
  const installApp = translations.installApp
  const showPromptInstall = useLocalStorageValue<boolean>("showPromptInstall", {
    defaultValue: true,
  })

  const [, reset] = useTimeoutEffect(() => inviteToAddToScreen(), 2 * 60 * 1000)

  const inviteToAddToScreen = async () => {
    if (showPromptInstall.value === false) {
      return
    }

    //Don't show prompt if running as PWA
    const isPWA =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        (window.navigator.standalone as boolean))
    if (isPWA) {
      return
    }

    //If another dialogue is open, try again later
    if (dialogStore.status && dialogStore.status === "pending") return reset()

    const { title, bodyText } = installPrompt
      ? installApp.automatic
      : installApp.manual

    const dialogStatus = await openDialog({
      title,
      bodyText,
      imgSrc: "/icon-192x192.png",
      imgCaption: "GoodWallet",
      acceptBtnText: "Ok",
    })

    if (dialogStatus === "accepted") {
      installPrompt?.prompt()
      showPromptInstall.set(false)
    }
  }
  return null
}
