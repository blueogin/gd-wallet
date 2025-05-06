import { CELO_ADDRESS, ZERO_ADDRESS } from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import { FALLBACK_TOKENS } from "../fallbackTokens"
import * as lifi from "../sdks/lifi"
import { toByChain } from "../utils"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS_IDS } from "@/chain/chains"
import type { Prices } from "@/tokens/types"
import { getGoodDollarPrice } from "@/utils/onChainGoodDollarPrice"

type ChainId = number
type Address = string

export async function getPrices([config]: [Config]): Promise<Prices> {
  const gdPrice = await getGoodDollarPrice()
  console.log("gdPrice", gdPrice)
  const { chainIds, chainTypes, apiUrl } = config.lifiConfig
  const pricesLifi: Map<
    ChainId,
    Map<Address, { priceUSD?: string }>
  > = await lifi.getTokens(chainIds, chainTypes, apiUrl)

  // Add fallback prices from FallbackTokens
  for (const [chainId, tokensOfChainFallback] of FALLBACK_TOKENS.entries()) {
    if (!AVAILABLE_CHAINS_IDS.includes(chainId)) {
      continue
    }
    const pricesOfChain =
      pricesLifi.get(chainId) ??
      new NormalizedAddressMap<string, { priceUSD?: string }>()
    for (const [address, tokenFallback] of tokensOfChainFallback.entries()) {
      let priceUSD = tokenFallback.priceUSD
      if (tokenFallback.symbol === "G$" && gdPrice) {
        priceUSD = gdPrice
      }
      if (!pricesOfChain.has(address)) {
        //Special case for CELO where LIFI only provides prices for the ERC20 representation
        if (chainId === CELO_CHAIN_ID && address === ZERO_ADDRESS) {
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
