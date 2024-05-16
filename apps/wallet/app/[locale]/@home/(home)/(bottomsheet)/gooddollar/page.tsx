"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { map, max, sum } from "lodash"
import { useEffect, useMemo, useRef, useState } from "react"

import { FUSE, GOODDOLLAR_NETS } from "ethers-utils"
import { useTranslation } from "translations"

import { ClaimButton } from "./components/ClaimButton"
import { ClaimFooter } from "./components/ClaimFooter"
import { Claimed } from "./components/Claimed"
import { ReadyToClaim } from "./components/ReadyToClaim"
import { RequireWhitelist } from "./components/RequireWhitelist"
import { Chains, Claim, Whitelist } from "./hooks/types"
import { useClaimNotifications } from "./hooks/useClaimNotifications"
import { useMultichainGoodDollar } from "./hooks/useMultichainGoodDollar"
import animationData from "./splash.json"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { config } from "@/config"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { useLogger } from "@/hooks/useLogger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTimeout } from "@/hooks/useTimeout"
import { useSessionContext } from "@/login"

const PRIMARY_CHAIN: Chains = FUSE

const getEligibleChains = (whitelist: Whitelist, claim: Claim) => {
  return GOODDOLLAR_NETS.filter((chainId) => {
    return whitelist[chainId].isWhitelisted && !claim[chainId].hasClaimed
  })
}

const getClaimableAmounts = (claim: Claim, eligibleChains: Chains[]) => {
  return eligibleChains.map((chainId) => {
    return {
      chainId,
      amount: claim[chainId].amount,
    }
  })
}

const getDailyStats = (claim: Claim) => {
  const perChainStats = GOODDOLLAR_NETS.map((chainId) => claim[chainId].stats)
    .filter((x) => x !== undefined)
    .map((stats) => {
      return {
        claimers: stats?.claimers ?? 0,
        claimedAmount: stats?.claimAmount ?? 0,
        distribution: stats?.distribution ?? 0,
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
  const hasCalledFaucetsRef = useRef(false)
  const hasSyncedWhitelistsRef = useRef(false)

  const {
    notifyOfClaimInitiation,
    notifyOfClaimSuccess,
    notifyOfClaimFailure,
  } = useClaimNotifications()

  const {
    areWhitelistsLoading,
    whitelist,
    faucet,
    areClaimsLoading,
    claim,
    syncWhitelists,
  } = useMultichainGoodDollar({
    claimConfig: config.g$claim,
    address,
    signer,
    userName,
  })

  // Call faucet for each whitelisted chain and sync whitelists on page load
  useEffect(() => {
    // Call faucets
    if (!hasCalledFaucetsRef.current && !areWhitelistsLoading) {
      GOODDOLLAR_NETS.filter(
        (chainId) => whitelist[chainId].isWhitelisted,
      ).forEach((chainId) => {
        faucet[chainId].callFaucet()
      })

      hasCalledFaucetsRef.current = true
    }

    // Sync whitelists
    if (address && !hasSyncedWhitelistsRef.current && !areWhitelistsLoading) {
      syncWhitelists(address).then(
        () => (hasSyncedWhitelistsRef.current = true),
      )
    }
  }, [areWhitelistsLoading, whitelist, faucet, address, syncWhitelists])

  const eligibleChains = useMemo(() => {
    return getEligibleChains(whitelist, claim)
  }, [whitelist, claim])

  const goHome = useRouteTransition(`/${locale}`)

  const onClaim = () => {
    eligibleChains.forEach((chainId) => {
      const updateNotification = notifyOfClaimInitiation(
        chainId,
        claim[chainId].amount,
      )
      claim[chainId]
        .claim()
        .then(() =>
          notifyOfClaimSuccess(
            chainId,
            claim[chainId].amount,
            updateNotification,
          ),
        )
        .catch((e: Error) => {
          notifyOfClaimFailure(chainId, updateNotification)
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
  if (areWhitelistsLoading || areClaimsLoading) {
    return <LoadingSpinner />
  }

  // If not whitelisted on Fuse, then trigger whitelist flow
  const onWhitelist = () => whitelist[PRIMARY_CHAIN].whitelist()
  if (!whitelist[PRIMARY_CHAIN].isWhitelisted) {
    return <RequireWhitelist onWhitelist={onWhitelist} />
  }

  const isReadyToClaim = eligibleChains.length > 0

  return (
    <div className="flex flex-col h-full justify-evenly items-center text-center">
      {/* top */}
      <div>
        {isReadyToClaim ? (
          <ReadyToClaim
            claimableAmounts={getClaimableAmounts(claim, eligibleChains)}
          />
        ) : (
          <Claimed />
        )}
      </div>
      {/* middle */}
      <div>
        <ClaimButton
          isReadyToClaim={isReadyToClaim}
          getNextClaimDate={() => claim[PRIMARY_CHAIN].getNextClaimDate()}
          onClaim={onClaim}
        />
      </div>

      {/* bottom */}
      <div>
        <ClaimFooter dailyStats={getDailyStats(claim)} />
      </div>
    </div>
  )
}
