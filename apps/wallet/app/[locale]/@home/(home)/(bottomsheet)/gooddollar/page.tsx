"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { useEffect, useRef, useState } from "react"

import { getChainName } from "ethers-utils"
import { getG$ContractAddress } from "gooddollar/contracts/pool"
import { useTranslation } from "translations"

import { useG$ClaimMultichain } from "./hooks/useG$ClaimMultichain"
import animationData from "./splash.json"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { Claim } from "@/components/GoodDollar/Claim"
import {
  Item,
  useNotificationHubContext,
} from "@/components/NotificationHub/NotificationHubContext"
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { useLogger } from "@/hooks/useLogger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTimeout } from "@/hooks/useTimeout"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function Page() {
  const log = useLogger()
  const { locale, translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  useBottomSheetLayout({
    title: goodDollarTranslations.title,
  })

  const { signer, userName, address } = useSessionContext()
  const { createNotification } = useNotificationHubContext()

  const onClose = useRouteTransition(`/${locale}`)

  const { mutateBalances } = useTokenBalances(config, address)
  const { captureEvent } = useAnalytics()

  const updateClaimNotificationMap = useRef<
    Record<number, (item: Item) => void>
  >({})

  const {
    g$MultiClaim,
    isWhiteListed,
    claimableAmountFuse,
    claimableAmountCelo,
    dailyNumberOfClaimers,
    dailyClaimedAmount,
    dailyTotalAmount,
    hasClaimed,
    nextClaim,
    getWhitelistUrl,
    wasJustWhitelisted,
  } = useG$ClaimMultichain({
    claimConfig: config.g$claim,
    address,
    signer,
    userName,
    onMultiClaim: onClose,
    onClaimInitiated: (chainId, amount) => {
      const { updateNotification } = createNotification({
        msg: `${goodDollarTranslations.claimInitiated(formatValue(amount, { precision: 2 }), getChainName(chainId))}`,
        state: "pending",
      })
      updateClaimNotificationMap.current[chainId] = updateNotification
    },
    onClaimSucceeded: (chainId, amount) => {
      captureEvent({
        type: AnalyticsEventTypes.GoodDollarClaimSucceeded,
        chainId,
        amount,
      })

      const updateNotification = updateClaimNotificationMap.current[chainId]
      delete updateClaimNotificationMap.current[chainId]

      updateNotification({
        msg: `${goodDollarTranslations.claimSucceeded(formatValue(amount, { precision: 2 }), getChainName(chainId))}`,
        state: "resolved",
      })

      postMessageToReactNative({ type: "GOODDOLLAR_CLAIMED", chainId, amount })

      // Mutate gooddollar balances
      const tokenAddress = getG$ContractAddress(chainId, "GoodDollar")
      if (tokenAddress) {
        mutateBalances()
      }
    },
    onClaimFailed: (chainId, error) => {
      captureEvent({ type: AnalyticsEventTypes.GoodDollarClaimFailed, chainId })

      const updateNotification = updateClaimNotificationMap.current[chainId]
      delete updateClaimNotificationMap.current[chainId]

      updateNotification({
        msg: `${goodDollarTranslations.claimFailed(getChainName(chainId))}`,
        state: "rejected",
      })
      log.error(error)
    },
  })

  const [whitelistUrl, setWhitelistUrl] = useState<string>()
  const [justWhitelisted, setJustWhitelisted] = useState(false)
  const [showComponent, setShowComponent] = useState(false)
  const isVerified = isWhiteListed || justWhitelisted

  // show animation for 3 seconds on open
  useTimeout(() => setShowComponent(true), 5000)

  useEffect(() => {
    try {
      if (wasJustWhitelisted()) {
        captureEvent({ type: AnalyticsEventTypes.GoodDollarWhiteListed })
        setJustWhitelisted(true)
      }
    } catch (e) {
      if (e instanceof Error) {
        log.warn("useG$Claim failed to whitelist:", e.message)
      }
    }
  }, [wasJustWhitelisted, setJustWhitelisted, captureEvent, log])

  // TODO: depending of the final UI may be removed
  useEffect(() => {
    if (showComponent && !isVerified) {
      getWhitelistUrl().then(setWhitelistUrl)
    }
  }, [showComponent, isVerified, getWhitelistUrl, setWhitelistUrl])

  return showComponent ? (
    <Claim
      isWhiteListed={isVerified}
      isReadyToClaim={isVerified && !hasClaimed}
      claimableAmountFuse={claimableAmountFuse}
      claimableAmountCelo={claimableAmountCelo}
      nextClaim={nextClaim}
      dailyNumberOfClaimers={dailyNumberOfClaimers}
      dailyClaimedAmount={dailyClaimedAmount}
      dailyTotalAmount={dailyTotalAmount}
      whitelistUrl={whitelistUrl} // TODO: depending of the final UI may be replaced via onWhitelist={whitelist}
      onClaim={g$MultiClaim}
    />
  ) : (
    <Player autoplay src={animationData} className="player" />
  )
}
