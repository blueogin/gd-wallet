import { CELO, FUSE } from "ethers-utils"
import { ClaimStats } from "gooddollar"

import { Item } from "@/components/NotificationHub/NotificationHubContext"

export const GOODDOLLAR_NETS = [FUSE, CELO] as const
export type ChainId = (typeof GOODDOLLAR_NETS)[number]

export type Claim = {
  chainId: ChainId
  amount: number
  hasClaimed: boolean
  stats: ClaimStats
  claim: () => Promise<string>
  getNextClaimDate: () => Promise<Date>
}

export type Faucet = {
  chainId: ChainId
  callFaucet: () => Promise<void>
}

export type Whitelist = {
  chainId: ChainId
  isWhitelisted: boolean
  whitelist: () => Promise<void>
}

export type UpdateNotification = (item: Item) => void
