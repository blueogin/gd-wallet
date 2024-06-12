import { flatmap, imap } from "itertools"

import { TESTNETS } from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import * as coingecko from "../sdks/coingecko"
import * as lifi from "../sdks/lifi"
import { toByChain } from "../utils"
import type { Prices } from "@/tokens/types"

type ChainId = number
type Address = string

const coinGeckoPricesCache: Map<string, string> = new Map()

export async function getPrices([config, amounts]: [
  Config,
  Map<ChainId, Map<Address, unknown>>,
]): Promise<Prices> {
  const pricesLifi: Map<
    ChainId,
    Map<Address, { priceUSD?: string }>
  > = await lifi.getTokens(
    config.lifiConfig.chainIds,
    config.lifiConfig.apiUrl,
    getPricesCacheParams(),
  )

  // Add coingecko prices for missing lifi prices
  await Promise.all(
    flatmap(amounts.entries(), ([chainId, amountsOfChain]) => {
      if (TESTNETS.includes(chainId)) {
        return []
      }

      let pricesOfChainLifi = pricesLifi.get(chainId)
      if (!pricesOfChainLifi) {
        pricesOfChainLifi = new NormalizedAddressMap<
          Address,
          { priceUSD?: string }
        >()
        pricesLifi.set(chainId, pricesOfChainLifi)
      }

      return imap(amountsOfChain.keys(), async (tokenAddress) => {
        const priceLifi = pricesOfChainLifi.get(tokenAddress)
        const isPriceMissing = priceLifi?.priceUSD === undefined
        if (isPriceMissing) {
          try {
            const priceUSD = await coingecko.getPriceUSD(chainId, tokenAddress)
            coinGeckoPricesCache.set(chainId + tokenAddress, priceUSD)

            pricesOfChainLifi.set(tokenAddress, { priceUSD })
          } catch (e) {
            console.warn(
              `error fetching coingecko price for token (${chainId}, ${tokenAddress})`,
              e,
            )
            const priceUSD =
              coinGeckoPricesCache.get(chainId + tokenAddress)
            pricesOfChainLifi.set(tokenAddress, { priceUSD })
          }
        }
      })
    }),
  )

  return toByChain(pricesLifi, toPrice)
}

function toPrice(
  _: unknown,
  __: unknown,
  { priceUSD }: { priceUSD?: string },
): string | undefined {
  return priceUSD
}

/**
 * URL search params to append to LiFi endpoing to bypass cache for fresh prices
 */
export function getPricesCacheParams() {
  return {
    rsa: Math.floor(new Date().getMinutes() / 10).toString(),
  }
}
