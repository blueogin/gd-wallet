import type { Signer } from "ethers/providers"

import { GOODDOLLAR_NETS } from "ethers-utils"
import { ClaimConfig, ClaimStats } from "gooddollar"

import { Item } from "@/components/NotificationHub/NotificationHubContext"

export type Chains = (typeof GOODDOLLAR_NETS)[number]

export type ISigner = Pick<
  Signer,
  "getAddress" | "signTransaction" | "signMessage"
>

export type ClaimAPI = {
  isLoading: boolean
  amount: number
  hasClaimed: boolean
  stats: ClaimStats | undefined
  claim: () => Promise<string>
  getNextClaimDate: () => Promise<Date>
}
export type Claim = {
  [chain in Chains]: ClaimAPI
}

export type FaucetAPI = {
  callFaucet: () => Promise<void>
}
export type Faucet = {
  [chain in Chains]: FaucetAPI
}

export type WhitelistAPI = {
  isLoading: boolean
  isWhitelisted: boolean
  whitelist: () => Promise<void>
}
export type Whitelist = {
  [chain in Chains]: WhitelistAPI
}

export type UseMultichainGoodDollarOptions = {
  claimConfig: ClaimConfig
  address?: string
  signer?: ISigner
  userName?: string
}

export type MultichainGoodDollarAPI = {
  areWhitelistsLoading: boolean
  whitelist: Whitelist
  faucet: Faucet
  areClaimsLoading: boolean
  claim: Claim
  syncWhitelists: (address: string) => Promise<void>
}

export type UpdateNotification = (item: Item) => void
