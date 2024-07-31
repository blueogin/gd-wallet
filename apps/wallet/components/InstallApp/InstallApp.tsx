"use client"

import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"

import { useTranslation } from "translations"

import { dialogStore, openDialog } from "@/ui/dialog/dialogStore"

const isMobile = typeof window !== "undefined" && window.innerWidth < 768

export default function InstallApp() {
  const translations = useTranslation()

  const appIsInstalledLocalStorage = useLocalStorageValue("appIsInstalled")
  const [, reset] = useTimeoutEffect(() => inviteToAddToScreen(), 2 * 60 * 1000)

  const inviteToAddToScreen = async () => {
    if (appIsInstalledLocalStorage.value || !isMobile) return
    if (dialogStore.status && dialogStore.status === "pending") return reset()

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
