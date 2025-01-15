import { FixedNumber } from "ethers"

import { getProvider, parseAmountBytes, parseAmountWei } from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import * as alchemy from "../sdks/alchemy"
import * as multicall from "../sdks/multicall"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import type { Tokens } from "@/tokens/types"

type ChainId = number
type Address = string

//TODO : simplify this type
type tokensOfChain = NonNullable<ReturnType<Tokens["get"]>>

export async function getAmountsForChain(
  config: Config,
  tokensOfChain: tokensOfChain,
  address: string,
  chainId: ChainId,
): Promise<NormalizedAddressMap<Address, FixedNumber>> {
  if (!config.alchemyConfig.chainIds.includes(chainId)) {
    return multicall.getAmounts(chainId, tokensOfChain, address)
  }

  const rpc = config.rpcUrls[chainId]
  if (!rpc) {
    throw Error(`RPC for chainId ${chainId} does not exist`)
  }

  const amountsForChain = new NormalizedAddressMap<Address, FixedNumber>()
  const alchemyTokenBalancesPromise = alchemy.getTokenBalances(rpc, address)
  const nativeToken = tokensOfChain.native
  if (nativeToken) {
    const provider = getProvider(chainId)
    const nativeBalanceWei = await provider.getBalance(address)
    if (nativeBalanceWei > 0) {
      const nativeBalance = parseAmountWei(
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
        const balance = parseAmountBytes(amountWei, token.decimals)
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
}
