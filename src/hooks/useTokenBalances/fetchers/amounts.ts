import { FixedNumber } from "ethers"
import { ifilter, imap } from "itertools"

import { isNativeToken } from "ethers-utils"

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
        const amountsOfChainAlchemy = amountsAlchemy.get(chainId)
        const tokensOfChainFiltered = amountsOfChainAlchemy
          ? new Map(
              ifilter(
                tokensOfChain,
                ([address]) =>
                  amountsOfChainAlchemy.has(address) || isNativeToken(address),
              ),
            )
          : tokensOfChain

        const amountsOfChainLifi = await multicall.getAmounts(
          rpcUrl,
          chainId,
          tokensOfChainFiltered,
          address,
        )

        if (amountsOfChainLifi.size === 0) {
          return
        }

        amounts.set(chainId, amountsOfChainLifi)
      } catch (err) {
        console.error(`error fetching token on Chain ${chainId}`, err)
      }
    }),
  )

  return amounts
}
