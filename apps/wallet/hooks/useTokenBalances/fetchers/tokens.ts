import { TESTNETS } from "ethers-utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { Config } from "../config"
import { FALLBACK_TOKENS } from "../fallbackTokens"
import * as lifi from "../sdks/lifi"
import { isEqual, toByChain } from "../utils"
import {
  type TokenIdentifier,
  type TokenInfo,
  type Tokens,
} from "@/tokens/types"

export async function getTokens([config]: [Config]): Promise<Tokens> {
  const tokensLifi = await lifi.getTokens(
    config.lifiConfig.chainIds,
    config.lifiConfig.apiUrl,
  )

  // Add fallback tokens
  for (const [chainId, tokensOfChainFallback] of FALLBACK_TOKENS.entries()) {
    if (!config.includeTestnetTokens && TESTNETS.includes(chainId)) {
      continue
    }
    const tokensOfChain =
      tokensLifi.get(chainId) ?? new NormalizedAddressMap<string, TokenInfo>()
    for (const [address, tokenFallback] of tokensOfChainFallback.entries()) {
      if (!tokensOfChain.has(address)) {
        tokensOfChain.set(address, tokenFallback)
      }
    }
    tokensLifi.set(chainId, tokensOfChain)
  }

  return toByChain(tokensLifi, toToken)
}

/**
 * Mutates token input
 */
function toToken(
  chainId: number,
  address: string,
  token: TokenInfo,
): TokenInfo & TokenIdentifier {
  return Object.assign(token, { chainId, address, isEqual })
}
