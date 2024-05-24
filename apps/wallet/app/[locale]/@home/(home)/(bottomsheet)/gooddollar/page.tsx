"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { map, max, sum } from "lodash"
import { useEffect, useMemo, useState } from "react"

import { FUSE } from "ethers-utils"
import { syncWhitelist } from "gooddollar"
import { useTranslation } from "translations"

import { ClaimButton } from "./components/ClaimButton"
import { ClaimFooter } from "./components/ClaimFooter"
import { Claimed } from "./components/Claimed"
import { ReadyToClaim } from "./components/ReadyToClaim"
import { RequireWhitelist } from "./components/RequireWhitelist"
import { ChainId, Claim, GOODDOLLAR_NETS, Whitelist } from "./hooks/types"
import { useClaimNotifications } from "./hooks/useClaimNotifications"
import { useMultichainGoodDollar } from "./hooks/useMultichainGoodDollar"
import animationData from "./splash.json"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { config } from "@/config"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { useLogger } from "@/hooks/useLogger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTimeout } from "@/hooks/useTimeout"
import { useSessionContext } from "@/login"

const PRIMARY_CHAIN: ChainId = FUSE

const getEligibleClaims = (
  whitelists: Record<ChainId, Whitelist>,
  claims: Record<ChainId, Claim>,
) => {
  return GOODDOLLAR_NETS.map((chainId) => ({
    w: whitelists[chainId],
    c: claims[chainId],
  }))
    .filter(({ w, c }) => w.isWhitelisted && !c.hasClaimed)
    .map(({ c }) => c)
}

const getClaimableAmounts = (claims: Claim[]) => {
  return claims.map(({ chainId, amount }) => {
    return {
      chainId,
      amount,
    }
  })
}

const getDailyStats = (claims: Record<ChainId, Claim>) => {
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

  useBottomSheetLayout({
    title: goodDollarTranslations.title,
  })

  const { signer, userName, address } = useSessionContext()
  const [showComponent, setShowComponent] = useState(false)

  const { captureEvent } = useAnalytics()

  const {
    notifyOfClaimInitiation,
    notifyOfClaimSuccess,
    notifyOfClaimFailure,
  } = useClaimNotifications()

  const { whitelists, claims, faucets } = useMultichainGoodDollar({
    claimConfig: config.g$claim,
    address,
    signer,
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
      .filter(({ wl }) => wl.isWhitelisted)
      .forEach(({ f }) => f.callFaucet())
  }, [whitelists, faucets])

  // Check and call whitelist sync on page load
  useEffect(() => {
    if (!address || !whitelists) {
      return
    }

    const nonWhitelisted = Object.values(whitelists).find(
      (wl) => !wl.isWhitelisted,
    )

    if (whitelists[PRIMARY_CHAIN].isWhitelisted && nonWhitelisted) {
      syncWhitelist(address).then((wasSynced) => {
        wasSynced &&
          captureEvent({
            type: AnalyticsEventTypes.GoodDollarWhitelistSynced,
            address,
          })
      })
    }
  }, [address, whitelists, captureEvent])

  const goHome = useRouteTransition(`/${locale}`)

  const onClaim = () => {
    eligibleClaims.forEach((claim) => {
      const updateNotification = notifyOfClaimInitiation(
        claim.chainId,
        claim.amount,
      )
      claim
        .claim()
        .then(() =>
          notifyOfClaimSuccess(claim.chainId, claim.amount, updateNotification),
        )
        .catch((e: Error) => {
          notifyOfClaimFailure(claim.chainId, updateNotification)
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
  if (!whitelists[PRIMARY_CHAIN].isWhitelisted) {
    return (
      <RequireWhitelist
        onWhitelist={() => whitelists[PRIMARY_CHAIN].whitelist()}
      />
    )
  }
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
          getNextClaimDate={() => claims[PRIMARY_CHAIN].getNextClaimDate()}
          onClaim={onClaim}
        />
      </div>

      {/* bottom */}
      <div>
        <ClaimFooter dailyStats={getDailyStats(claims)} />
      </div>
    </div>
  )
}
