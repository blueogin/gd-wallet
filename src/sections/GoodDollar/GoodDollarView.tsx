"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"
import { ethers, formatUnits } from "ethers"
import { map, max, sum, uniqBy } from "lodash"
import { useEffect, useMemo, useState } from "react"
import useSWRImmutable from "swr/immutable"

import {
  BroadcastOptions,
  BroadcastResult,
  estimateTypeAndFees,
} from "ethers-utils"
import { syncWhitelist } from "gooddollar"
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
  OneTimeReward,
  Whitelist,
  isClaimOk,
  isWhitelistOk,
} from "./hooks/types"
import { useMultichainGoodDollar } from "./hooks/useMultichainGoodDollar"
import { useOneTimeReward } from "./hooks/useOneTimeReward"
import animationData from "./splash.json"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { CELO_CHAIN_ID, FUSE_CHAIN_ID } from "@/chain/chain-ids"
import { getChainName } from "@/chain/chains"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { addPropagatingTx } from "@/hooks/useLedger"
import { TxDirection } from "@/hooks/useLedger/types"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { openDialog } from "@/ui/dialog/dialogStore"
import { useNotifications } from "@/ui/notifications/useNotifications"
import { postMessageToReactNative } from "@/utils/messageReactNative"
import { isEligibleForWelcomeReward } from "@/utils/welcomeRewardEligibility"

export const formatOptions = { precision: 2, useLargeNumberFormat: true }

const PRIMARY_CHAIN: ChainId = FUSE_CHAIN_ID

type EligibleClaim = {
  chainId: ChainId
  amount: number
  gasLimit: bigint
  claim: () => Promise<BroadcastResult>
  type: "daily" | "oneTime"
  nextClaimDate?: Date
}

export type EligibleClaimWithGas = EligibleClaim & {
  sufficientGas: boolean
}

const getEligibleClaims = (
  whitelists: Record<ChainId, Whitelist>,
  claims: Record<ChainId, Claim>,
  oneTimeReward: OneTimeReward,
) => {
  const eligibleClaims: EligibleClaim[] = GOODDOLLAR_NETS.map((chainId) => ({
    w: whitelists[chainId],
    c: claims[chainId],
  }))
    .filter(
      ({ w, c }) =>
        isWhitelistOk(w) && w.isWhitelisted && isClaimOk(c) && !c.hasClaimed,
    )
    .map(({ c }) => ({ ...c, type: "daily" }) as EligibleClaim)

  if (
    isEligibleForWelcomeReward() &&
    !oneTimeReward.isError &&
    oneTimeReward.isActive &&
    !oneTimeReward.hasClaimedReward &&
    oneTimeReward.canClaimReward &&
    oneTimeReward.rewardAmount > 0 &&
    oneTimeReward.claimReward &&
    oneTimeReward.gasLimit
  ) {
    eligibleClaims.push({
      chainId: oneTimeReward.chainId,
      amount: oneTimeReward.rewardAmount,
      gasLimit: oneTimeReward.gasLimit,
      claim: oneTimeReward.claimReward,
      type: "oneTime",
    })
  }
  return eligibleClaims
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

export default function GoodDollarView() {
  const { locale, translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const { captureEvent } = useAnalytics()
  setBottomSheetProps({ title: goodDollarTranslations.title })
  const { set: setNextClaimUtcMillis } =
    useLocalStorageValue<number>("nextClaimUtcMillis")

  const { signer, userName } = useSessionContext()
  const oneTimeReward = useOneTimeReward({
    claimConfig: config.g$claim,
    chainId: CELO_CHAIN_ID,
    signer: signer?.EVM,
    skip: !isEligibleForWelcomeReward(),
  })

  const evmAddress = signer?.EVM.address
  const [showComponent, setShowComponent] = useState(false)

  const { createNotification, updateNotification } = useNotifications()
  const {
    balances,
    tokens,
    prices,
    mutateBalancesForChain: mutateBalances,
  } = useTokenBalances()

  const { whitelists, claims, faucets } = useMultichainGoodDollar({
    claimConfig: config.g$claim,
    signer: signer?.EVM,
    userName,
  })

  const eligibleClaims = useMemo(() => {
    if (!whitelists || !claims || !oneTimeReward) {
      return []
    }

    return getEligibleClaims(whitelists, claims, oneTimeReward)
  }, [whitelists, claims, oneTimeReward])

  const uniqueChains = useMemo(() => {
    return uniqBy(eligibleClaims, "chainId").map(({ chainId }) => chainId)
  }, [eligibleClaims])

  const { data: broadcastOptions } = useSWRImmutable(
    [uniqueChains, "gasPrices"],
    async ([chains]) => {
      const chaintoGasPrice = new Map<
        (typeof chains)[number],
        BroadcastOptions
      >()
      await Promise.all(
        chains.map(async (chainId) => {
          const broadcastOption = await estimateTypeAndFees(chainId)
          chaintoGasPrice.set(chainId, broadcastOption)
        }),
      )
      return chaintoGasPrice
    },
    {
      refreshInterval: 30000,
      keepPreviousData: true,
    },
  )

  const eligibleClaimsWithGasInfo = useMemo(() => {
    if (!eligibleClaims || !broadcastOptions || !balances || !tokens) {
      return []
    }

    return eligibleClaims.map((claim) => {
      const broadcastOption = broadcastOptions.get(claim.chainId)
      const maxFeePerGas =
        broadcastOption &&
        (broadcastOption.type === 0
          ? broadcastOption.gasPrice
          : broadcastOption.maxFeePerGas)
      let sufficientGas = false
      if (maxFeePerGas) {
        const maxGasCost = claim.gasLimit * maxFeePerGas
        const nativeBalance = balances.byChain.getNativeBy({
          chainId: claim.chainId,
        })
        const nativeToken = tokens.getNativeBy({ chainId: claim.chainId })
        if (nativeBalance && nativeToken) {
          sufficientGas =
            maxGasCost <=
            ethers.parseUnits(nativeBalance.amount, nativeToken.decimals)
        }
      }
      return {
        ...claim,
        sufficientGas,
      }
    })
  }, [balances, tokens, eligibleClaims, broadcastOptions])

  //Call faucet for each whitelisted chain on page load
  useEffect(() => {
    if (!whitelists || !faucets || !claims) {
      return
    }

    GOODDOLLAR_NETS.map((chainId) => ({
      wl: whitelists[chainId],
      f: faucets[chainId],
      c: claims[chainId],
    }))
      .filter(({ wl }) => isWhitelistOk(wl) && wl.isWhitelisted)
      .map(({ f, c }) =>
        f.callFaucet(c.isError ? undefined : c.gasLimit).then((result) => {
          if (result === "topped") {
            //If any faucet call is successful, then update balances to not trigger insufficientGas warning
            mutateBalances(f.chainId)
            captureEvent({
              type: AnalyticsEventTypes.GoodDollarFaucetSucceeded,
              chainId: f.chainId,
            })
          } else if (result === "error") {
            captureEvent({
              type: AnalyticsEventTypes.GoodDollarFaucetFailed,
              chainId: f.chainId,
            })
          }
        }),
      )
  }, [whitelists, faucets, claims, captureEvent, mutateBalances])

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
        if (wasSynced) {
          captureEvent({
            type: AnalyticsEventTypes.GoodDollarWhitelistSynced,
            address: evmAddress,
          })
        }
      })
    }
  }, [evmAddress, whitelists, captureEvent])

  const goHome = useRouteTransition(`/${locale}`)

  const onClaim = () => {
    const ongoingClaims = new Map<ChainId, Promise<void>>()

    eligibleClaimsWithGasInfo
      .filter((claim) => claim.sufficientGas)
      .forEach(async (claim) => {
        const { amount, chainId, type } = claim

        const notificationId = createNotification({
          message: `${goodDollarTranslations.claimInitiated(formatValue(amount, formatOptions), getChainName(chainId))}`,
          status: "pending",
        })

        //If there's another claim on the same chain, wait for it to finish to not issues tx's with duplicate nonces
        while (true) {
          const ongoingClaim = ongoingClaims.get(chainId)
          if (ongoingClaim) {
            await ongoingClaim
          } else {
            break
          }
        }

        const currentClaim = claim
          .claim()
          .then(({ txResponse, txReceipt }) => {
            const tokenAddress = getG$ContractAddress(chainId, "GoodDollar")
            const tokenPrice = prices?.get(chainId)?.get(tokenAddress)
            const usdAmount = tokenPrice ? Number(tokenPrice) * amount : 0

            captureEvent({
              type:
                type === "daily"
                  ? AnalyticsEventTypes.GoodDollarClaimSucceeded
                  : AnalyticsEventTypes.GoodDollarOneTimeRewardClaimSucceeded,
              chainId,
              amount,
              usdAmount,
            })

            updateNotification({
              id: notificationId,
              message: `${goodDollarTranslations.claimSucceeded(formatValue(amount, formatOptions), getChainName(chainId))}`,
              status: "success",
              autoClose: true,
            })

            const nativeToken = tokens?.getNativeBy({ chainId })
            const gasUsed = txReceipt && txReceipt.gasUsed * txReceipt.gasPrice
            const gas =
              gasUsed && nativeToken
                ? formatUnits(gasUsed, nativeToken.decimals)
                : undefined

            addPropagatingTx({
              hash: txResponse.hash,
              chainId: chainId,
              method: type === "daily" ? "Claimed" : "Welcome Reward",
              //The tx-response received, is for the wallet -> contract invocation :
              from: txResponse.to ?? "0x0",
              to: txResponse.from ?? "0x0",
              tokenAddress,
              amount: amount.toString(),
              timestamp: new Date().getTime() / 1000,
              txDirection: TxDirection.INCOMING,
              gas,
            })

            if (type === "daily") {
              postMessageToReactNative({
                type: "GOODDOLLAR_CLAIMED",
                chainId,
                amount,
              })
              setNextClaimUtcMillis(
                claim.nextClaimDate?.getTime() ??
                  Date.now() + 1000 * 60 * 60 * 24,
              )
            } else {
              const { title, bodyText, acceptBtnText } =
                goodDollarTranslations.welcomeRewardDialog
              openDialog({
                title,
                bodyText,
                acceptBtnText,
              })
            }
            mutateBalances(chainId)
          })
          .catch((e: Error) => {
            captureEvent({
              type:
                type === "daily"
                  ? AnalyticsEventTypes.GoodDollarClaimFailed
                  : AnalyticsEventTypes.GoodDollarOneTimeRewardClaimFailed,
              chainId,
            })
            updateNotification({
              id: notificationId,
              message: `${goodDollarTranslations.claimFailed(getChainName(chainId))}`,
              status: "error",
              autoClose: false,
            })
            console.error(e)
          })
          .finally(() => {
            ongoingClaims.delete(chainId)
          })
        ongoingClaims.set(chainId, currentClaim)
      })
    goHome()
  }

  // Show animation for 5 seconds on page open
  useTimeoutEffect(() => setShowComponent(true), 5000)
  if (!showComponent) {
    return (
      <div style={{ height: "100%", overflow: "hidden" }}>
        <Player autoplay src={animationData} className="player " />
      </div>
    )
  }

  // Show loading spinner if hooks are still loading after the player
  if (!whitelists || !claims || !oneTimeReward || !broadcastOptions) {
    return <LoadingSpinner />
  }

  // If not whitelisted on Fuse, then trigger whitelist flow
  const primaryWl = whitelists[PRIMARY_CHAIN]
  if (isWhitelistOk(primaryWl) && !primaryWl.isWhitelisted) {
    return (
      <RequireWhitelist
        onWhitelist={() =>
          primaryWl.whitelist().then(() =>
            captureEvent({
              type: AnalyticsEventTypes.GoodDollarWhiteListTriggered,
            }),
          )
        }
      />
    )
  }

  const okClaims = Object.values(claims).filter(isClaimOk)
  const nextClaimDate =
    okClaims.length > 0 ? okClaims[0].nextClaimDate : undefined

  const hasClaims = eligibleClaimsWithGasInfo.length > 0
  return (
    <div className="flex flex-col h-full justify-evenly items-center text-center">
      {/* top */}
      <div>
        {hasClaims ? (
          <ReadyToClaim claimableAmounts={eligibleClaimsWithGasInfo} />
        ) : (
          <Claimed />
        )}
      </div>
      {/* middle */}
      <div>
        <ClaimButton
          hasClaims={hasClaims}
          claimsOutOfGas={
            hasClaims &&
            eligibleClaimsWithGasInfo.filter((claim) => claim.sufficientGas)
              .length === 0
          }
          nextClaimDate={nextClaimDate}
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
