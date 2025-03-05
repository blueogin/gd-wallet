import { isAddress } from "ethers/address"
import { FixedNumber } from "ethers/utils"

import { EVMProvider } from "./types"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import { ETHEREUM_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import * as Ethers from "@/ethers-utils"
import { NormalizedAddressMap } from "@/hooks/useTokenBalances/NormalizedAddressMap"
import * as alchemy from "@/hooks/useTokenBalances/sdks/alchemy"
import * as multicall from "@/hooks/useTokenBalances/sdks/multicall"

const alchemySupportedChainIds = config.alchemyConfig.chainIds as number[]

export const getEVMProvider = (): EVMProvider => {
  return {
    family: "EVM",
    getAddressForName: async (name) => {
      try {
        const ethersProvider = Ethers.getProvider(ETHEREUM_CHAIN_ID)
        return await ethersProvider.resolveName(name)
      } catch (e) {
        console.warn(`Failed to get address for ENS ${name}`, e)
        return null
      }
    },
    getNameForAddress: async (address) => {
      try {
        const ethersProvider = Ethers.getProvider(ETHEREUM_CHAIN_ID)
        return await ethersProvider.resolveName(address)
      } catch (e) {
        console.warn(`Failed to get Name for Address ${address}`, e)
        return null
      }
    },
    isValidAddress: isAddress,
    getAmounts: async (chainId, tokensOfChain, address) => {
      if (!alchemySupportedChainIds.includes(chainId)) {
        return multicall.getAmounts(chainId, tokensOfChain, address)
      }
      const rpc = config.rpcUrls[chainId]
      if (!rpc) {
        throw Error(`RPC for chainId ${chainId} does not exist`)
      }

      const amountsForChain = new NormalizedAddressMap<string, FixedNumber>()
      const alchemyTokenBalancesPromise = alchemy.getTokenBalances(rpc, address)
      const nativeToken = tokensOfChain.native
      if (nativeToken) {
        const ethersProvider = Ethers.getProvider(chainId)
        const nativeBalanceWei = await ethersProvider.getBalance(address)
        if (nativeBalanceWei > 0) {
          const nativeBalance = Ethers.parseAmountWei(
            nativeBalanceWei,
            nativeToken.decimals,
          )
          amountsForChain.set(nativeToken.address, nativeBalance)
        }
      }
      try {
        const alchemyAmounts = await alchemyTokenBalancesPromise
        for (const [address, amountWei] of alchemyAmounts) {
          const token = tokensOfChain.get(address)
          if (token) {
            const balance = Ethers.parseAmountBytes(amountWei, token.decimals)
            amountsForChain.set(address, balance)
          }
        }
      } catch (e) {
        console.error(`Error getting alchemy balance for chainId ${chainId}`, e)
        captureEvent({
          type: AnalyticsEventTypes.TokenBalanceError,
          chainId,
          reason: e instanceof Error ? e.message : "Unknown",
        })
      }
      return amountsForChain
    },
  }
}
