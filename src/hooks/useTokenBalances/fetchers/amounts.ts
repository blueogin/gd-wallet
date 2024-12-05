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
  const amountsAlchemy = new Map(
    await Promise.all(
      imap(config.alchemyConfig.chainIds, async (chainId) => {
        const rpc = config.rpcUrls[chainId]
        if (!rpc) {
          throw Error(`RPC for Alchemy chainId ${chainId} does not exist`)
        }

        return [chainId, await alchemy.getTokenBalances(rpc, address)] as const
      }),
    ).catch((err) => {
      console.error("error fetching token balances from Alchemy", err)
      return undefined
    }),
  )

  const amounts = new Map<ChainId, Map<Address, FixedNumber>>()
  await Promise.all(
    imap(tokens.entries(), async ([chainId, tokensOfChain]) => {
      const rpcUrl = config.rpcUrls[chainId]
      if (!rpcUrl) {
        throw Error(`rpcUrl for chainId ${chainId} does not exist`)
      }

      //In case of (rpc) errors on one chain, don't halt operation on the others
      try {
        let amountsForChain = new Map<string, FixedNumber>()

        const amountsOfChainAlchemy = amountsAlchemy.get(chainId)
        if (amountsOfChainAlchemy) {
          for (const [address, amountWei] of amountsOfChainAlchemy) {
            const token = tokensOfChain.get(address)
            if (token) {
              const balance = parseAmountBytes(amountWei, token.decimals)
              amountsForChain.set(address, balance)
            }
          }
          //Add native balance (not included in above call)
          const nativeToken = tokens.getNativeBy({ chainId })
          if (nativeToken) {
            const provider = await getProvider(chainId)
            const nativeBalanceWei = await provider.getBalance(address)
            if (nativeBalanceWei > 0) {
              const nativeToken = tokens.getNativeBy({ chainId })
              if (nativeToken) {
                const nativeBalance = parseAmountWei(
                  nativeBalanceWei,
                  nativeToken.decimals,
                )
                amountsForChain.set(nativeToken.address, nativeBalance)
              }
            }
          }
        } else {
          amountsForChain = await multicall.getAmounts(
            rpcUrl,
            chainId,
            tokensOfChain,
            address,
          )
        }

        if (amountsForChain.size === 0) {
          return
        }

        amounts.set(chainId, amountsForChain)
      } catch (err) {
        console.error(`error fetching token on Chain ${chainId}`, err)
      }
    }),
  )

  return amounts
}
