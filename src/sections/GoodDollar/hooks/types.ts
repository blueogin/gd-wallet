import { BroadcastResult } from "ethers-utils"
import { ClaimStats } from "gooddollar"

import { CELO_CHAIN_ID, FUSE_CHAIN_ID } from "@/chain/chain-ids"

export const GOODDOLLAR_NETS = [FUSE_CHAIN_ID, CELO_CHAIN_ID] as const
export type ChainId = (typeof GOODDOLLAR_NETS)[number]

export type GoodDollarError = {
  isError: true
  error: Error
}

export type ClaimOk = {
  isError: false
  chainId: ChainId
  amount: number
  hasClaimed: boolean
  stats: ClaimStats
  gasLimit: bigint
  nextClaimDate: Date
  claim: () => Promise<BroadcastResult>
}

export type Claim = GoodDollarError | ClaimOk

export function isClaimOk(claim: Claim): claim is ClaimOk {
  return !claim.isError
}

export type Faucet = {
  chainId: ChainId
  callFaucet: (
    gasLimit: bigint | undefined,
  ) => Promise<"skipped" | "topped" | "error">
}

export type WhitelistOk = {
  isError: false
  chainId: ChainId
  isWhitelisted: boolean
  whitelist: () => Promise<void>
}

export type Whitelist = GoodDollarError | WhitelistOk

export function isWhitelistOk(whitelist: Whitelist): whitelist is WhitelistOk {
  return !whitelist.isError
}

export type OneTimeRewardOk = {
  isError: false
  chainId: ChainId
  isActive: boolean
  rewardAmount: number
  canClaimReward?: boolean
  hasClaimedReward?: boolean
  gasLimit?: bigint
  claimReward?: () => Promise<BroadcastResult>
}

export type OneTimeReward = GoodDollarError | OneTimeRewardOk

export function isOneTimeRewardOk(
  oneTimeReward: OneTimeReward,
): oneTimeReward is OneTimeRewardOk {
  return !oneTimeReward.isError
}
