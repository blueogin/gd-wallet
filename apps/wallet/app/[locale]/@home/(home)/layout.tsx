"use client"

import * as Sentry from "@sentry/nextjs"
import Link from "next/link"
import { useSelectedLayoutSegment } from "next/navigation"
import { RefObject, useEffect, useMemo, useRef, useState } from "react"

import { getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { ActivityHistory } from "@/components/ActivityHistory/ActivityHistory"
import {
  RoundButton,
  RoundButtonType,
} from "@/components/Form/RoundButton/RoundButton"
import { Menu } from "@/components/Menu"
import { News } from "@/components/News/News"
import { NotificationHub } from "@/components/NotificationHub/NotificationHub"
import { ProfileCard } from "@/components/ProfileCard"
import { BottomSheet } from "@/components/Snippet/BottomSheet/BottomSheet"
import { Fallback } from "@/components/Snippet/Fallback"
import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"
import { TokenList } from "@/components/TokenList/TokenList"
import { config } from "@/config"
import { useBottomSheetContext } from "@/hooks/context"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useScrollObserver } from "@/hooks/useScrollObserver"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { Chain } from "@/utils/chain"
import { getDefaultChain } from "@/utils/getDefaultChain"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { locale, translations } = useTranslation()
  const homeTranslations = translations.home
  const { address, authProvider, userName, profileImage } = useSessionContext()
  const {
    balances,
    tokens,
    isLoading: isTokensLoading,
  } = useTokenBalances(config, address)

  const tokenBalancesByUsdValue = useMemo(
    () =>
      tokens &&
      balances &&
      balances.byUsdValue.flatMap((balance) => {
        const token = tokens.getBy(balance)
        const { chainId } = balance

        return token === undefined
          ? []
          : [
              {
                ...token,
                ...balance,
                chainName: getChainName(chainId),
              },
            ]
      }),
    [tokens, balances],
  )

  const { title, subtitle, onBack } = useBottomSheetContext()
  const isBottomSheetOpen = useSelectedLayoutSegment() === "(bottomsheet)"
  const { identifyUser, captureEvent } = useAnalytics()
  const onCloseBottomSheet = useRouteTransition(`/${locale}`)

  useEffect(() => {
    if (address) {
      const username = userName ?? address

      identifyUser(address)
      captureEvent({
        type: AnalyticsEventTypes.LoggedIn,
        authProvider: authProvider ?? "None",
      })

      Sentry.setUser({ id: address, username })

      postMessageToReactNative({
        type: "LOGIN",
        addresses: [{ type: "EVM", address }],
        user: {
          username,
          profilePictureUrl: profileImage ?? null,
        },
      })
    }
  }, [
    address,
    userName,
    profileImage,
    authProvider,
    identifyUser,
    captureEvent,
  ])

  const dashboardRootDiv = useRef<HTMLDivElement>(null)
  useEffectScrollToTop(dashboardRootDiv, isBottomSheetOpen)

  const [selectedChain, setSelectedChain] = useState<Chain>(getDefaultChain)

  const menuScrollRef = useRef(null)
  const { hasScrolledPast } = useScrollObserver(menuScrollRef)

  return (
    <Fallback showLoading={!address}>
      <Backdrop enable={isBottomSheetOpen} />
      <div
        ref={dashboardRootDiv}
        className={
          "fixed h-full w-full scroll-smooth overflow-y-auto " +
          (isBottomSheetOpen ? "pointer-events-none" : "")
        }
      >
        <Menu
          hasScrolledPast={hasScrolledPast}
          balanceUSD={balances?.aggregatedUsdValue}
          balanceETH={balances?.aggregatedEthValue}
        />

        <div className="px-6 flex flex-col gap-6">
          <ProfileCard
            address={address}
            buttonDisabled={true}
            buttonHidden={config.env === "production"}
            buttonText={homeTranslations.deposit}
            userName={userName}
            profileImage={profileImage}
            aggregatedUsdValue={balances?.aggregatedUsdValue}
            aggregatedEthValue={balances?.aggregatedEthValue}
          />
          <div className="flex gap-3 justify-around flex-wrap pb-3">
            <Link href={`/${locale}/send`} scroll={false}>
              <RoundButton
                buttonType={RoundButtonType.Send}
                text={homeTranslations.send}
              />
            </Link>
            <Link href={`/${locale}/receive`} scroll={false}>
              <RoundButton
                buttonType={RoundButtonType.Receive}
                text={homeTranslations.receive}
              />
            </Link>
            {config.env !== "production" && (
              <RoundButton
                buttonType={RoundButtonType.Swap}
                text={homeTranslations.swap}
                disabled={true}
              />
            )}
            <Link href={`/${locale}/gooddollar`} scroll={false}>
              <RoundButton
                buttonType={RoundButtonType.GoodDollar}
                text={homeTranslations.claim}
              />
            </Link>
          </div>
          {/* ref scoll point where sticky menu appears */}
          <div ref={menuScrollRef} />
          <div className="flex-1">
            <Tabs>
              <Tab
                label={homeTranslations.crypto}
                onSelect={() =>
                  captureEvent({
                    type: AnalyticsEventTypes.CryptoTabSelected,
                  })
                }
              >
                <Fallback showLoading={isTokensLoading}>
                  <TokenList tokenList={tokenBalancesByUsdValue} />
                </Fallback>
              </Tab>
              <Tab
                label={homeTranslations.activity}
                onSelect={() =>
                  captureEvent({
                    type: AnalyticsEventTypes.ActivityHistoryTabSelected,
                  })
                }
              >
                <ActivityHistory
                  selectedChain={selectedChain}
                  setSelectedChain={setSelectedChain}
                />
              </Tab>
              <Tab
                label={homeTranslations.news}
                onSelect={() =>
                  captureEvent({
                    type: AnalyticsEventTypes.NewsTabSelected,
                  })
                }
              >
                <News />
              </Tab>
            </Tabs>
          </div>
        </div>
      </div>

      {/* pop ups */}
      <BottomSheet
        title={title}
        subtitle={subtitle}
        onBack={onBack}
        isOpen={isBottomSheetOpen}
        onClose={onCloseBottomSheet}
        className="z-[2]"
      >
        {children}
      </BottomSheet>

      {/* Notification Hub */}
      <NotificationHub />
    </Fallback>
  )
}

const Backdrop = ({ enable }: { enable: boolean }) => {
  return (
    <div
      style={{
        width: "calc(100% - 1.5rem)",
        height: enable ? "100%" : "0",
      }}
      className={
        "z-[1] left-0 right-0 m-auto fixed transition opacity-0 ease-in-out duration-[300ms] z-4 rounded-xl " +
        (enable ? "opacity-100" : "")
      }
    >
      <div className="h-full w-full backdrop-grayscale-1 bg-gray-3/30 rounded-xl" />
    </div>
  )
}

const useEffectScrollToTop = (ref: RefObject<HTMLElement>, scroll: boolean) => {
  useEffect(() => {
    if (scroll) {
      ref.current?.scrollTo(0, 0)
    }
  }, [ref, scroll])
}
