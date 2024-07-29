"use client"

import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import { dialogStore, openDialog } from "@/ui/dialog/dialogStore"

const isMobile = typeof window !== "undefined" && window.innerWidth < 768

export default function InstallApp() {
  const translations = useTranslation()
  const dialogSnap = useSnapshot(dialogStore)

  const appIsInstalledLocalStorage = useLocalStorageValue("appIsInstalled")
  const [, reset] = useTimeoutEffect(() => inviteToAddToScreen(), 2 * 60 * 1000)

  const inviteToAddToScreen = async () => {
    if (appIsInstalledLocalStorage.value || !isMobile) return
    if (dialogSnap.status && dialogSnap.status === "pending") {
      reset()
      return
    }

    const dialogStatus = await openDialog({
      title: translations.translations.installApp.title,
      bodyText: translations.translations.installApp.bodyText,
      imgSrc: "/icon-192x192.png",
      imgCaption: "GoodWallet",
      acceptBtnText: "Ok",
    })

    if (dialogStatus && dialogStatus !== "pending") {
      appIsInstalledLocalStorage.set("true")
    }
  }

  return null
}
