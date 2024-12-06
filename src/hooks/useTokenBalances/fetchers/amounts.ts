import { FixedNumber } from "ethers"
import { imap } from "itertools"

import { getProvider, parseAmountBytes, parseAmountWei } from "ethers-utils"

import { Config } from "../config"
import * as alchemy from "../sdks/alchemy"
import * as multicall from "../sdks/multicall"
import type { Tokens } from "@/tokens/types"

type ChainId = number
type Address = string

export async function getAmounts([config, tokens, address]: [
  Config,
  Tokens,
  string,
]): Promise<Map<ChainId, Map<Address, FixedNumber>>> {
  const amounts = new Map<ChainId, Map<Address, FixedNumber>>()
  const promises = imap(tokens.entries(), async ([chainId, tokensOfChain]) => {
    const rpc = config.rpcUrls[chainId]
    if (!rpc) {
      throw Error(`RPC for chainId ${chainId} does not exist`)
    }
    let amountsForChain: Map<string, FixedNumber>
    if (config.alchemyConfig.chainIds.includes(chainId)) {
      amountsForChain = new Map<string, FixedNumber>()
      const alchemyTokenBalancesPromise = alchemy.getTokenBalances(rpc, address)
      const nativeToken = tokens.getNativeBy({ chainId })
      if (nativeToken) {
        const provider = await getProvider(chainId)
        const nativeBalanceWei = await provider.getBalance(address)
        if (nativeBalanceWei > 0) {
          const nativeBalance = parseAmountWei(
            nativeBalanceWei,
            nativeToken.decimals,
          )
          amountsForChain.set(nativeToken.address, nativeBalance)
        }
      }
      const alchemyAmounts = await alchemyTokenBalancesPromise
      for (const [address, amountWei] of alchemyAmounts) {
        const token = tokensOfChain.get(address)
        if (token) {
          const balance = parseAmountBytes(amountWei, token.decimals)
          amountsForChain.set(address, balance)
        }
      }
    } else {
      amountsForChain = await multicall.getAmounts(
        rpc,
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
