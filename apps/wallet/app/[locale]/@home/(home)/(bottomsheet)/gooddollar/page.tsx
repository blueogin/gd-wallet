"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { map, max, sum } from "lodash"
import { useEffect, useMemo, useState } from "react"

import { FUSE, getChainName } from "ethers-utils"
import { formatG$, syncWhitelist } from "gooddollar"
import { getG$ContractAddress } from "gooddollar/contracts/pool"
import { useTranslation } from "translations"

import { ClaimButton } from "./components/ClaimButton"
import { ClaimFooter } from "./components/ClaimFooter"
import { Claimed } from "./components/Claimed"
import { ReadyToClaim } from "./components/ReadyToClaim"
import { RequireWhitelist } from "./components/RequireWhitelist"
import {
  ChainId,
  Claim,
  ClaimOk,
  GOODDOLLAR_NETS,
  Whitelist,
  isClaimOk,
  isWhitelistOk,
} from "./hooks/types"
import { useMultichainGoodDollar } from "./hooks/useMultichainGoodDollar"
import animationData from "./splash.json"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { addPropagatingTx } from "@/hooks/useLedger"
import { TxDirection } from "@/hooks/useLedger/types"
import { useLogger } from "@/hooks/useLogger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTimeout } from "@/hooks/useTimeout"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { useNotifications } from "@/services/notifications/useNotifications"
import { postMessageToReactNative } from "@/utils/messageReactNative"

const PRIMARY_CHAIN: ChainId = FUSE

const getEligibleClaims = (
  whitelists: Record<ChainId, Whitelist>,
  claims: Record<ChainId, Claim>,
) => {
  return GOODDOLLAR_NETS.map((chainId) => ({
    w: whitelists[chainId],
    c: claims[chainId],
  }))
    .filter(
      ({ w, c }) =>
        isWhitelistOk(w) && w.isWhitelisted && isClaimOk(c) && !c.hasClaimed,
    )
    .map(({ c }) => c as ClaimOk)
}

const getClaimableAmounts = (claims: ClaimOk[]) => {
  return claims.map(({ chainId, amount }) => {
    return {
      chainId,
      amount,
    }
  })
}

const getDailyStats = (claims: ClaimOk[]) => {
  const perChainStats = Object.values(claims).map(({ stats }) => {
    return {
      claimers: stats.claimers,
      claimedAmount: stats.claimAmount,
      distribution: stats.distribution,
    }
  })
  return {
    dailyNumberOfClaimers: max(map(perChainStats, "claimers")) as number,
    dailyClaimedAmount: sum(map(perChainStats, "claimedAmount")),
    dailyTotalAmount: sum(map(perChainStats, "distribution")),
  }
}

export default function Page() {
  const log = useLogger()
  const { locale, translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const { captureEvent } = useAnalytics()
  useBottomSheetLayout({
    title: goodDollarTranslations.title,
  })

  const { signer, userName } = useSessionContext()
  const evmAddress = signer?.EVM.address
  const [showComponent, setShowComponent] = useState(false)

  const { createNotification, updateNotification } = useNotifications()
  const { mutateBalances } = useTokenBalances(config, evmAddress)

  const { whitelists, claims, faucets } = useMultichainGoodDollar({
    claimConfig: config.g$claim,
    signer: signer?.EVM,
    userName,
  })

  const eligibleClaims = useMemo(() => {
    if (!whitelists || !claims) {
      return []
    }
    return getEligibleClaims(whitelists, claims)
  }, [whitelists, claims])

  //Call faucet for each whitelisted chain on page load
  useEffect(() => {
    if (!whitelists || !faucets) {
      return
    }
    GOODDOLLAR_NETS.map((chainId) => ({
      wl: whitelists[chainId],
      f: faucets[chainId],
    }))
      .filter(({ wl }) => isWhitelistOk(wl) && wl.isWhitelisted)
      .forEach(({ f }) => f.callFaucet())
  }, [whitelists, faucets])

  // Check and call whitelist sync on page load
  useEffect(() => {
    if (!evmAddress || !whitelists) {
      return
    }

    const nonWhitelisted = Object.values(whitelists)
      .filter(isWhitelistOk)
      .find((wl) => !wl.isWhitelisted)

    const primaryWl = whitelists[PRIMARY_CHAIN]
    if (isWhitelistOk(primaryWl) && primaryWl.isWhitelisted && nonWhitelisted) {
      syncWhitelist(evmAddress).then((wasSynced) => {
        wasSynced &&
          captureEvent({
            type: AnalyticsEventTypes.GoodDollarWhitelistSynced,
            address: evmAddress,
          })
      })
    }
  }, [evmAddress, whitelists, captureEvent])

  const goHome = useRouteTransition(`/${locale}`)

  const onClaim = () => {
    eligibleClaims.forEach(async (claim) => {
      const { amount, chainId } = claim

      const notificationId = createNotification({
        message: `${goodDollarTranslations.claimInitiated(formatValue(amount, { precision: 2 }), getChainName(chainId))}`,
        status: "pending",
      })

      claim
        .claim()
        .then(({ txResponse, txReceipt }) => {
          captureEvent({
            type: AnalyticsEventTypes.GoodDollarClaimSucceeded,
            chainId,
            amount,
          })

          updateNotification({
            id: notificationId,
            message: `${goodDollarTranslations.claimSucceeded(formatValue(amount, { precision: 2 }), getChainName(chainId))}`,
            status: "success",
            autoClose: true,
          })

          const gasUsed = txReceipt && txReceipt.gasUsed * txReceipt.gasPrice
          const gas = gasUsed ? formatG$(gasUsed, chainId) : NaN.toString()

          addPropagatingTx({
            hash: txResponse.hash,
            chainId: chainId,
            method: "claim",
            from: txResponse.from ?? "0x0",
            to: evmAddress ?? "0x0",
            tokenAddress: getG$ContractAddress(chainId, "GoodDollar"),
            tokenName: "GoodDollar",
            tokenSymbol: "G$",
            amount: amount.toString(),
            timestamp: new Date().getTime() / 1000,
            txDirection: TxDirection.INCOMING,
            gas,
          })

          postMessageToReactNative({
            type: "GOODDOLLAR_CLAIMED",
            chainId,
            amount,
          })

          const tokenAddress = getG$ContractAddress(chainId, "GoodDollar")
          if (tokenAddress) {
            mutateBalances()
          }
        })
        .catch((e: Error) => {
          captureEvent({
            type: AnalyticsEventTypes.GoodDollarClaimFailed,
            chainId,
          })
          updateNotification({
            id: notificationId,
            message: `${goodDollarTranslations.claimFailed(getChainName(chainId))}`,
            status: "error",
            autoClose: false,
          })
          log.error(e)
        })
    })
    goHome()
  }

  // Show animation for 5 seconds on page open
  useTimeout(() => setShowComponent(true), 5000)
  if (!showComponent) {
    return <Player autoplay src={animationData} className="player" />
  }

  // Show loading spinner if hooks are still loading after the player
  if (!whitelists || !claims) {
    return <LoadingSpinner />
  }

  // If not whitelisted on Fuse, then trigger whitelist flow
  const primaryWl = whitelists[PRIMARY_CHAIN]
  if (isWhitelistOk(primaryWl) && !primaryWl.isWhitelisted) {
    return <RequireWhitelist onWhitelist={() => primaryWl.whitelist()} />
  }

  const okClaims = Object.values(claims).filter(isClaimOk)
  const nextClaimDate =
    okClaims.length > 0
      ? okClaims[0].getNextClaimDate
      : () => Promise.resolve(new Date())

  const isReadyToClaim = eligibleClaims.length > 0
  return (
    <div className="flex flex-col h-full justify-evenly items-center text-center">
      {/* top */}
      <div>
        {isReadyToClaim ? (
          <ReadyToClaim
            claimableAmounts={getClaimableAmounts(eligibleClaims)}
          />
        ) : (
          <Claimed />
        )}
      </div>
      {/* middle */}
      <div>
        <ClaimButton
          isReadyToClaim={isReadyToClaim}
          getNextClaimDate={nextClaimDate}
          onClaim={onClaim}
        />
      </div>

      {/* bottom */}
      <div>
        <ClaimFooter dailyStats={getDailyStats(okClaims)} />
      </div>
    </div>
  )
}
