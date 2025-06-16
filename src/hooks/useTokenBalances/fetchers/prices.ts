import { CELO_ADDRESS, DOGE_NATIVE_ADDRESS, ZERO_ADDRESS } from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import { FALLBACK_TOKENS } from "../fallbackTokens"
import * as lifi from "../sdks/lifi"
import { toByChain } from "../utils"
import { BNB_CHAIN_ID, CELO_CHAIN_ID, DOGE_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import type { Prices } from "@/tokens/types"
import { getGoodDollarPrice } from "@/utils/onChainGoodDollarPrice"

type ChainId = number
type Address = string

let gdPrice: string | undefined = undefined

export async function getPrices([config]: [Config]): Promise<Prices> {
  const { chainIds, chainTypes, apiUrl } = config.lifiConfig
  const pricesLifi: Map<
    ChainId,
    Map<Address, { priceUSD?: string }>
  > = await lifi.getTokens(chainIds, chainTypes, apiUrl)

  // Add fallback prices from FallbackTokens
  for (const [chainId, tokensOfChainFallback] of FALLBACK_TOKENS.entries()) {
    const chain = AVAILABLE_CHAINS.get(chainId)
    if (!chain) {
      continue
    }
    const pricesOfChain =
      pricesLifi.get(chainId) ??
      new NormalizedAddressMap<string, { priceUSD?: string }>(chain.family)
    for (const [address, tokenFallback] of tokensOfChainFallback.entries()) {
      if (!pricesOfChain.has(address)) {
        let priceUSD = tokenFallback.priceUSD
        if (tokenFallback.symbol === "G$") {
          if (!gdPrice) {
            gdPrice = await getGoodDollarPrice()
          }
          priceUSD = gdPrice
        }

        if (chainId === DOGE_CHAIN_ID && address === DOGE_NATIVE_ADDRESS) {
          //Binance Pegged Doge
          priceUSD = pricesLifi
            .get(BNB_CHAIN_ID)
            ?.get("0xbA2aE424d960c26247Dd6c32edC70B295c744C43")?.priceUSD
        }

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
