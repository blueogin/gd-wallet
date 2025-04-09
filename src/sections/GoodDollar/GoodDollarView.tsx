"use client"

import { Player } from "@lottiefiles/react-lottie-player"
import { useLocalStorageValue, useTimeoutEffect } from "@react-hookz/web"
import { ethers, formatUnits } from "ethers"
import { map, max, sum, uniqBy } from "lodash"
import { useEffect, useMemo, useState } from "react"
import useSWRImmutable from "swr/immutable"
import { useSnapshot } from "valtio"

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
import { inviteCodeState } from "./stores/inviteCodeStore"
import {
  joinAndCollectInviteState,
  refresh,
} from "./stores/joinAndCollectInviteBountyStore"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { getChainName } from "@/chain/chains"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { getUser } from "@/gooddollar/methods/invite"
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

const PRIMARY_CHAIN: ChainId = CELO_CHAIN_ID

type EligibleClaim = {
  chainId: ChainId
  amount: number
  gasLimit: bigint
  claim: () => Promise<BroadcastResult>
} & (
  | {
      type: "daily"
      nextClaimDate: Date
    }
  | {
      type: "oneTime" | "invite"
    }
)

const TYPE_TO_SUCCESS_EVENT_MAP: Record<
  EligibleClaim["type"],
  | AnalyticsEventTypes.GoodDollarClaimSucceeded
  | AnalyticsEventTypes.GoodDollarOneTimeRewardClaimSucceeded
  | AnalyticsEventTypes.GoodDollarInviteRewardClaimSucceeded
> = {
  daily: AnalyticsEventTypes.GoodDollarClaimSucceeded,
  oneTime: AnalyticsEventTypes.GoodDollarOneTimeRewardClaimSucceeded,
  invite: AnalyticsEventTypes.GoodDollarInviteRewardClaimSucceeded,
}
const TYPE_TO_FAILURE_EVENT_MAP: Record<
  EligibleClaim["type"],
  | AnalyticsEventTypes.GoodDollarClaimFailed
  | AnalyticsEventTypes.GoodDollarOneTimeRewardClaimFailed
  | AnalyticsEventTypes.GoodDollarInviteRewardClaimFailed
> = {
  daily: AnalyticsEventTypes.GoodDollarClaimFailed,
  oneTime: AnalyticsEventTypes.GoodDollarOneTimeRewardClaimFailed,
  invite: AnalyticsEventTypes.GoodDollarInviteRewardClaimFailed,
}

const TYPE_TO_METHOD_MAP: Record<EligibleClaim["type"], string> = {
  daily: "Claimed",
  oneTime: "Welcome Reward",
  invite: "Invite Reward",
}

export type EligibleClaimWithGas = EligibleClaim & {
  sufficientGas: boolean
}

const getEligibleClaims = (
  whitelists: Record<ChainId, Whitelist>,
  claims: Record<ChainId, Claim>,
  welcomeReward: OneTimeReward,
  inviteReward: EligibleClaim | undefined,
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

  // Push the invite reward last, as it can first be done after the daily claim
  if (inviteReward) {
    eligibleClaims.push(inviteReward)
  }

  if (
    isEligibleForWelcomeReward() &&
    !welcomeReward.isError &&
    welcomeReward.isActive &&
    !welcomeReward.hasClaimedReward &&
    welcomeReward.canClaimReward &&
    welcomeReward.rewardAmount > 0 &&
    welcomeReward.claimReward &&
    welcomeReward.gasLimit
  ) {
    eligibleClaims.push({
      chainId: welcomeReward.chainId,
      amount: welcomeReward.rewardAmount,
      gasLimit: welcomeReward.gasLimit,
      claim: welcomeReward.claimReward,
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
  const welcomeReward = useOneTimeReward({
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

  const joinAndCollectInviteBountySnap = useSnapshot(
    joinAndCollectInviteState,
  ).state

  const eligibleClaims = useMemo(() => {
    if (
      !whitelists ||
      !claims ||
      !welcomeReward ||
      joinAndCollectInviteBountySnap.state === "loading"
    ) {
      return []
    }

    let inviteReward: EligibleClaim | undefined
    if (
      joinAndCollectInviteBountySnap.state === "hasInviteCode" &&
      joinAndCollectInviteBountySnap.canJoinAndCollectBounty
    ) {
      inviteReward = {
        chainId: CELO_CHAIN_ID,
        amount: joinAndCollectInviteBountySnap.amount,
        gasLimit: joinAndCollectInviteBountySnap.gasLimit,
        claim: joinAndCollectInviteBountySnap.joinAndCollectBounty,
        type: "invite",
      }
    }

    if (
      joinAndCollectInviteBountySnap.state === "joinedInvite" &&
      joinAndCollectInviteBountySnap.canCollectBounty
    ) {
      inviteReward = {
        chainId: CELO_CHAIN_ID,
        amount: joinAndCollectInviteBountySnap.amount,
        gasLimit: joinAndCollectInviteBountySnap.gasLimit,
        claim: joinAndCollectInviteBountySnap.collectBounty,
        type: "invite",
      }
    }

    return getEligibleClaims(whitelists, claims, welcomeReward, inviteReward)
  }, [whitelists, claims, welcomeReward, joinAndCollectInviteBountySnap])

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

  //Refresh joinAndCollectInviteBounty store if whitelist status changes
  useEffect(() => {
    if (
      !whitelists ||
      joinAndCollectInviteBountySnap.state === "notWhitelisted"
    ) {
      return
    }
    const celoWhiteList = whitelists[CELO_CHAIN_ID]
    if (isWhitelistOk(celoWhiteList) && celoWhiteList.isWhitelisted) {
      refresh(signer?.EVM, inviteCodeState.state)
    }
  }, [signer, whitelists, joinAndCollectInviteBountySnap.state])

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
          .then(async ({ txResponse, txReceipt }) => {
            const tokenAddress = getG$ContractAddress(chainId, "GoodDollar")
            const tokenPrice = prices?.get(chainId)?.get(tokenAddress)
            const usdAmount = tokenPrice ? Number(tokenPrice) * amount : 0

            if (type === "invite" && evmAddress) {
              const user = await getUser(CELO_CHAIN_ID, evmAddress)
              if (!user.bountyPaid) {
                //If user is primarily whitelisted on Fuse, this will be the case
                throw new Error("User joined but couldn't collect bounty")
              }
            }

            captureEvent({
              type: TYPE_TO_SUCCESS_EVENT_MAP[type],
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
              method: TYPE_TO_METHOD_MAP[type],
              //The tx-response received, is for the wallet -> contract invocation :
              from: txResponse.to ?? "0x0",
              to: txResponse.from ?? "0x0",
              tokenAddress,
              amount: amount.toString(),
              timestamp: new Date().getTime() / 1000,
              txDirection: TxDirection.INCOMING,
              gas,
            })

            switch (type) {
              case "daily":
                postMessageToReactNative({
                  type: "GOODDOLLAR_CLAIMED",
                  chainId,
                  amount,
                })
                setNextClaimUtcMillis(claim.nextClaimDate.getTime())
                break
              case "invite":
              case "oneTime":
                const { title, bodyText, acceptBtnText } =
                  type === "oneTime"
                    ? goodDollarTranslations.welcomeRewardDialog
                    : goodDollarTranslations.inviteRewardDialog
                openDialog({
                  title,
                  bodyText,
                  acceptBtnText,
                })
                break
            }
            mutateBalances(chainId)
          })
          .catch((e: Error) => {
            captureEvent({
              type: TYPE_TO_FAILURE_EVENT_MAP[type],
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
  if (
    !whitelists ||
    !claims ||
    !welcomeReward ||
    !broadcastOptions ||
    joinAndCollectInviteBountySnap.state === "loading"
  ) {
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
