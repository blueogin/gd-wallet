import {
  CELO,
  CELO_ADDRESS,
  TESTNETS,
  ZERO_ADDRESS,
  isNativeToken,
} from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import { FALLBACK_TOKENS } from "../fallbackTokens"
import * as lifi from "../sdks/lifi"
import { toByChain } from "../utils"
import type { Prices } from "@/tokens/types"

type ChainId = number
type Address = string

export async function getPrices([config]: [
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

  // Add fallback prices from FallbackTokens
  for (const [chainId, tokensOfChainFallback] of FALLBACK_TOKENS.entries()) {
    if (!config.includeTestnetTokens && TESTNETS.includes(chainId)) {
      continue
    }
    const pricesOfChain =
      pricesLifi.get(chainId) ??
      new NormalizedAddressMap<string, { priceUSD?: string }>()
    for (const [address, tokenFallback] of tokensOfChainFallback.entries()) {
      let priceUSD = tokenFallback.priceUSD
      if (!pricesOfChain.has(address)) {
        //Special case for CELO where LIFI only provides prices for the ERC20 representation
        if (chainId === CELO && address === ZERO_ADDRESS) {
          const celoPrice = pricesOfChain.get(CELO_ADDRESS)?.priceUSD
          if (celoPrice) {
            priceUSD = celoPrice
          }
        }
        if (priceUSD) {
          pricesOfChain.set(address, { priceUSD })
        }
      }
    }
    pricesLifi.set(chainId, pricesOfChain)
  }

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
