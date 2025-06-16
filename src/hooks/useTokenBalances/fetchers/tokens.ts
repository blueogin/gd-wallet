import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { BLACKLIST_TOKENS } from "../blacklistTokens"
import { Config } from "../config"
import { FALLBACK_TOKENS } from "../fallbackTokens"
import * as lifi from "../sdks/lifi"
import { isEqual, toByChain } from "../utils"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import {
  type TokenIdentifier,
  type TokenInfo,
  type Tokens,
} from "@/tokens/types"

export async function getTokens([config]: [Config]): Promise<Tokens> {
  const { chainIds, chainTypes, apiUrl } = config.lifiConfig

  const tokensLifi = await lifi.getTokens(chainIds, chainTypes, apiUrl)
  // Add fallback tokens
  for (const [chainId, tokensOfChainFallback] of FALLBACK_TOKENS.entries()) {
    const chain = AVAILABLE_CHAINS.get(chainId)
    if (!chain) {
      continue
    }
    const tokensOfChain =
      tokensLifi.get(chainId) ??
      new NormalizedAddressMap<string, TokenInfo>(chain.family)
    for (const [address, tokenFallback] of tokensOfChainFallback.entries()) {
      if (!tokensOfChain.has(address)) {
        tokensOfChain.set(address, tokenFallback)
      }
    }
    tokensLifi.set(chainId, tokensOfChain)
  }

  // Remove blacklisted tokens
  for (const [chainId, tokensOfChainBlacklist] of BLACKLIST_TOKENS.entries()) {
    const tokensOfChain = tokensLifi.get(chainId)
    for (const address of tokensOfChainBlacklist.keys()) {
      tokensOfChain?.delete(address)
    }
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
