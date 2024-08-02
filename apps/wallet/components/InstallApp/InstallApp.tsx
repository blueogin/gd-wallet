"use client"

import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"
import { useState } from "react"
import { FaRegCircleXmark } from "react-icons/fa6"
import { MdOutlineAddBox, MdOutlineIosShare } from "react-icons/md"

import { useTranslation } from "translations"

import { dialogStore, openDialog } from "@/ui/dialog/dialogStore"
import { contentSizes } from "@/ui/global-styles"
import { installPrompt } from "@/utils/pwa"

export default function InstallApp() {
  const { translations } = useTranslation()
  const installApp = translations.installApp
  const showPromptInstall = useLocalStorageValue<boolean>("showPromptInstall", {
    defaultValue: true,
  })

  const [showBookInstruct, setShowBookInstruct] = useState(false)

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

    const isIPhone = /iPhone/.test(navigator.userAgent)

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
      if (installPrompt) {
        installPrompt.prompt()
      } else if (isIPhone) {
        setShowBookInstruct(true)
      }
      showPromptInstall.set(false)
    }
  }

  return (
    <div
      style={{
        display: showBookInstruct ? "flex" : "none",
        bottom: 20,
        position: "fixed",
        marginInline: "auto",
        justifyContent: "center",
        padding: 20,
        backgroundColor: "#212121",
        borderRadius: 10,
        margin: 20,
        fontSize: 16,
        alignItems: "center",
        flexWrap: "wrap",
        width: "-webkit-fill-available",
        maxWidth: contentSizes["--max-content-width"],
      }}
    >
      <FaRegCircleXmark
        style={{ position: "absolute", top: 10, right: 10, cursor: "pointer" }}
        onClick={() => {
          setShowBookInstruct(false)
        }}
      />
      Click the share icon
      <MdOutlineIosShare
        size={24}
        color="lightblue"
        style={{ marginInline: 4 }}
      />
      and then Add to Home Screen
      <MdOutlineAddBox size={24} style={{ marginInline: 4 }} />
    </div>
  )
}
