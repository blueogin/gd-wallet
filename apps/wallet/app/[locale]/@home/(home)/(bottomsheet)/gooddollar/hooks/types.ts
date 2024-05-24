import { CELO, FUSE } from "ethers-utils"
import { ClaimStats } from "gooddollar"

import { Item } from "@/components/NotificationHub/NotificationHubContext"

export const GOODDOLLAR_NETS = [FUSE, CELO] as const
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
  claim: () => Promise<string>
  getNextClaimDate: () => Promise<Date>
}

export type Claim = GoodDollarError | ClaimOk

export function isClaimOk(claim: Claim): claim is ClaimOk {
  return !claim.isError
}

export type Faucet = {
  chainId: ChainId
  callFaucet: () => Promise<void>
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

export type UpdateNotification = (item: Item) => void
