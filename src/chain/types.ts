import { FixedNumber } from "ethers/utils"

import { NormalizedAddressMap } from "@/hooks/useTokenBalances/NormalizedAddressMap"
import type { TokensOfChain } from "@/hooks/useTokenBalances/stores/amountsStore"

export const EVM_FAMILY = "EVM" as const
export const DOGE_FAMILY = "DOGE" as const
export const DOGE_TESTNET_FAMILY = "DOGE_TESTNET" as const

export const ChainFamily = [EVM_FAMILY, DOGE_FAMILY, DOGE_TESTNET_FAMILY]
export type ChainFamily = (typeof ChainFamily)[number]

export type Chain = {
  id: number
  family: ChainFamily
  name: string
  logoUrl?: string
  isTestnet: boolean
}

export type ChainProvider = {
  isValidAddress: (address: string) => boolean
  getAddressForName: (name: string) => Promise<string | null>
  getNameForAddress: (address: string) => Promise<string | null>
  getAmounts: (
    chainId: number,
    tokensOfChain: TokensOfChain,
    address: string,
  ) => Promise<NormalizedAddressMap<string, FixedNumber>>
}
