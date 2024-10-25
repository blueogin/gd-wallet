"use client"

import * as Sentry from "@sentry/nextjs"
import React, { useState } from "react"
import { useCallback } from "react"
import { MdContentCopy, MdOutlineWarningAmber } from "react-icons/md"

import { useTranslation } from "translations"

import useLocalStoredInvCode from "../Invite/useLocalStoredInvCode"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { ThreeDotsButton, ToolbarButton } from "@/components/Form/Button/Button"
import { Invite, Legacy, Legal, Logout, Support } from "@/components/Icons"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { truncateString } from "@/components/Utils/format"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"
import { getPrivateKey } from "@/login/adapters/privatekey"
import { getSessionFromLocalStorage } from "@/login/context/SessionContext/storage"
import { openDialog } from "@/ui/dialog/dialogStore"
import { useNotifications } from "@/ui/notifications/useNotifications"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function OptionsView() {
  const { locale, translations } = useTranslation()
  const { createNotification } = useNotifications()
  const optionsTranslations = translations.options
  setBottomSheetProps({ title: optionsTranslations.title })
  const { clearLocalStoredInvCode } = useLocalStoredInvCode()
  const { signer, logout: _logout } = useSessionContext()
  const { captureEvent, logout: logoutAnalytics } = useAnalytics()

  const [isEVMAddressOpen, setIsEVMAddressOpen] = useState(false)

  const handleCopyPrivateKey = async () => {
    const status = await openDialog({
      title: optionsTranslations.confirmation,
      bodyText: optionsTranslations.privateKeyExportDisclaimer,
      acceptBtnText: "OK",
      rejectBtnText: "Cancel",
    })

    if (status === "accepted") {
      createNotification({
        message: optionsTranslations.copiedPrivateKey,
        status: "success",
        autoClose: true,
      })

      getEvmPrivateKey()
        .then((v) => navigator.clipboard.writeText(v ?? ""))
        .then(() =>
          captureEvent({
            type: AnalyticsEventTypes.PrivateKeyCopied,
          }),
        )
        .finally(() => setIsEVMAddressOpen(false))
    }
  }

  const handleCopyPublicKey = async () => {
    navigator.clipboard
      .writeText(signer?.EVM.address ?? "")
      .then(() =>
        captureEvent({
          type: AnalyticsEventTypes.PublicKeyCopied,
        }),
      )
      .finally(() => setIsEVMAddressOpen(false))

    createNotification({
      message: optionsTranslations.copiedPublicKey,
      status: "success",
      autoClose: true,
    })
  }

  const gotoSupport = useRouteTransition(`/${locale}/support`)
  const gotoInvite = useRouteTransition(`/${locale}/invite`)
  const gotoLegal = useRouteTransition(`/${locale}/legal`)
  const gotoRoot = useRouteTransition(`/${locale}`)

  const logout = useCallback(async () => {
    clearLocalStoredInvCode()

    if (!_logout) {
      throw new Error("logout function is not defined")
    }
    await Sentry.close()
    _logout()
    captureEvent({ type: AnalyticsEventTypes.LoggedOut })
    logoutAnalytics()
    postMessageToReactNative({ type: "LOGOUT" })
    gotoRoot()
  }, [
    clearLocalStoredInvCode,
    _logout,
    captureEvent,
    logoutAnalytics,
    gotoRoot,
  ])

  //We read it directly from localStorage, to not expose a getPrivateKey function in the SessionContext
  const getEvmPrivateKey = useCallback(async () => {
    const session = await getSessionFromLocalStorage()
    if (session && session.type === "PRIVATE_KEY") {
      return getPrivateKey("EVM", session.masterSeed)
    }
  }, [])

  return (
    <div className="flex flex-col p-4 h-full">
      <div className="flex flex-col items-start self-stretch gap-6 pt-8 px-4 h-full">
        <div className="flex flex-col items-start self-stretch gap-5">
          <div className="flex flex-row border border-gray-2 rounded-2xl items-center self-stretch p-4 mb-4">
            <div className="flex flex-col">
              <div className="leading-normal text-gradient-color">
                {optionsTranslations.evmAddress}
              </div>
              <div className="text-gray-5">
                {truncateString(signer?.EVM.address)}
              </div>
            </div>
            <div className="ml-auto">
              <ThreeDotsButton onClick={() => setIsEVMAddressOpen(true)} />
            </div>
          </div>
          {config.env !== "production" && (
            <ToolbarButton icon={Invite} onClick={gotoInvite}>
              {optionsTranslations.inviteFriends}
            </ToolbarButton>
          )}

          <ToolbarButton icon={Support} onClick={gotoSupport}>
            {optionsTranslations.support}
          </ToolbarButton>
          <ToolbarButton icon={Legal} onClick={gotoLegal}>
            {optionsTranslations.legal}
          </ToolbarButton>
          <ToolbarButton
            icon={Legacy}
            onClick={() => {
              captureEvent({ type: AnalyticsEventTypes.GotoOldGoodWallet })
              window.location.href = "https://wallet.gooddollar.org?isV1=true"
            }}
          >
            {optionsTranslations.gotoGW1}
          </ToolbarButton>
          <ToolbarButton icon={Logout} onClick={logout}>
            {optionsTranslations.logout}
          </ToolbarButton>

          <BottomSlider
            isOpen={isEVMAddressOpen}
            setIsOpen={setIsEVMAddressOpen}
          >
            <div className="divide-y divide-gray-2 px-1">
              <div
                className="flex justify-start gap-x-6 py-3"
                onClick={handleCopyPublicKey}
              >
                <MdContentCopy size={24} />
                <p>{optionsTranslations.copyPublic}</p>
              </div>

              <div
                className="flex justify-start gap-x-6 py-3"
                onClick={handleCopyPrivateKey}
              >
                <MdOutlineWarningAmber size={24} />
                <p>{optionsTranslations.copyPrivate}</p>
              </div>
            </div>
          </BottomSlider>
        </div>
      </div>
    </div>
  )
}
