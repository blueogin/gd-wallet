import { FixedNumber } from "ethers"
import { imap } from "itertools"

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

export async function getAmounts([config, tokens, address]: [
  Config,
  Tokens,
  string,
]): Promise<Map<ChainId, NormalizedAddressMap<Address, FixedNumber>>> {
  const amounts = new Map<ChainId, NormalizedAddressMap<Address, FixedNumber>>()
  const promises = imap(tokens.entries(), async ([chainId, tokensOfChain]) => {
    const rpc = config.rpcUrls[chainId]
    if (!rpc) {
      throw Error(`RPC for chainId ${chainId} does not exist`)
    }
    let amountsForChain: NormalizedAddressMap<string, FixedNumber>
    if (config.alchemyConfig.chainIds.includes(chainId)) {
      amountsForChain = new NormalizedAddressMap<string, FixedNumber>()
      const alchemyTokenBalancesPromise = alchemy.getTokenBalances(rpc, address)
      const nativeToken = tokens.getNativeBy({ chainId })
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
    } else {
      amountsForChain = await multicall.getAmounts(
        chainId,
        tokensOfChain,
        address,
      )
    }

    if (amountsForChain.size === 0) {
      return
    }
    amounts.set(chainId, amountsForChain)
  })
  const r = await Promise.allSettled(promises)
  //Log errors, if any
  r.filter((p) => p.status === "rejected").forEach((p) =>
    console.error(p.reason),
  )
  return amounts
}
