"use client"

import * as Sentry from "@sentry/nextjs"
import React from "react"
import { useCallback } from "react"

import { useTranslation } from "translations"

import styles from "../OptionsView.module.css"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { ToolbarButton } from "@/components/Form/Button/Button"
import {
  Invite,
  Legacy,
  Legal,
  Logout,
  Privacy,
  Support,
} from "@/components/Icons"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"
import useLocalStoredInvCode from "@/sections/Invite/useLocalStoredInvCode"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function OptionsMenu() {
  const { locale, translations } = useTranslation()
  const optionsTranslations = translations.options
  setBottomSheetProps({ title: optionsTranslations.title })
  const { clearLocalStoredInvCode } = useLocalStoredInvCode()
  const { logout: _logout } = useSessionContext()
  const { captureEvent, logout: logoutAnalytics } = useAnalytics()

  const gotoExternal = (url: string, target?: string) => {
    if (typeof window !== "undefined") {
      window.open(url, target)
    }
  }
  const gotoInvite = useRouteTransition(`/${locale}/invite`)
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

  return (
    <div className={styles.toolbarContainer}>
      {config.env !== "production" && (
        <ToolbarButton icon={Invite} onClick={gotoInvite}>
          {optionsTranslations.inviteFriends}
        </ToolbarButton>
      )}
      <ToolbarButton
        icon={Support}
        onClick={() => {
          captureEvent({ type: AnalyticsEventTypes.GotoHelp })
          gotoExternal(
            "https://docs.gooddollar.org/wallet-and-products/new-goodwallet",
            "_blank",
          )
        }}
      >
        {optionsTranslations.support}
      </ToolbarButton>

      <ToolbarButton
        icon={Privacy}
        onClick={() => {
          captureEvent({ type: AnalyticsEventTypes.PrivacyPolicyTabSelected })
          gotoExternal("https://www.gooddollar.org/privacy-policy", "_blank")
        }}
      >
        {optionsTranslations.privacyPolicy}
      </ToolbarButton>

      <ToolbarButton
        icon={Legal}
        onClick={() => {
          captureEvent({ type: AnalyticsEventTypes.TermsOfUseTabSelected })
          gotoExternal("https://www.gooddollar.org/terms-of-use", "_blank")
        }}
      >
        {optionsTranslations.termsOfUse}
      </ToolbarButton>

      <ToolbarButton
        icon={Legacy}
        onClick={() => {
          captureEvent({ type: AnalyticsEventTypes.GotoOldGoodWallet })
          gotoExternal("https://wallet.gooddollar.org?isV1=true", "_blank")
        }}
      >
        {optionsTranslations.gotoGW1}
      </ToolbarButton>

      <ToolbarButton icon={Logout} onClick={logout}>
        {optionsTranslations.logout}
      </ToolbarButton>
    </div>
  )
}
