import { Token, TokensResponse } from "@lifi/sdk"

import { BNB_CHAIN_ID, CELO_CHAIN_ID, DOGE_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { CELO_ADDRESS, DOGE_NATIVE_ADDRESS, ZERO_ADDRESS } from "@/ethers-utils"
import { getGoodDollarPrice } from "@/app/api/tokens/onChainGoodDollarPrice"
import { BLACKLIST_TOKENS } from "./blacklistTokens"
import { FALLBACK_TOKENS } from "./fallbackTokens"

export const modifyLiFiResponse = async (
  tokensFromLifi: TokensResponse,
): Promise<TokensResponse> => {
  const res: TokensResponse = { tokens: {} }
  removeNotAvailableChains(tokensFromLifi, res)
  applyBlacklist(res)
  await addFallbackTokens(tokensFromLifi, res)
  return res
}

function removeNotAvailableChains(
  tokensFromLifi: TokensResponse,
  res: TokensResponse,
) {
  for (const chainId in tokensFromLifi.tokens) {
    const parsedChainId = parseInt(chainId)
    if (!AVAILABLE_CHAINS.get(parsedChainId)) {
      continue
    }

    res.tokens[chainId] = tokensFromLifi.tokens[chainId]
  }
}

function applyBlacklist(res: TokensResponse) {
  for (const chainId in res.tokens) {
    const parsedChainId = parseInt(chainId)
    const chainBlacklist = BLACKLIST_TOKENS.get(parsedChainId)
    if (chainBlacklist) {
      res.tokens[parsedChainId] = res.tokens[parsedChainId].filter(
        (token: Token) => {
          const isBlacklisted =
            chainBlacklist.has(token.address) ||
            chainBlacklist.has(token.address.toLowerCase())

          return !isBlacklisted
        },
      )
    }
  }
}

async function addFallbackTokens(
  tokensFromLifi: TokensResponse,
  res: TokensResponse,
) {
  for (const [chainId, fallbackTokensForChain] of FALLBACK_TOKENS.entries()) {
    if (!AVAILABLE_CHAINS.get(chainId)) {
      continue
    }
    const existingTokens = res.tokens[chainId] ?? []

    const existingAddresses = new Set(
      existingTokens.map((t) => t.address.toLowerCase()),
    )

    for (const [
      fallbackAddress,
      fallbackTokenData,
    ] of fallbackTokensForChain.entries()) {
      if (!existingAddresses.has(fallbackAddress.toLowerCase())) {
        const newToken: Token = {
          ...(fallbackTokenData as Token),
          address: fallbackAddress,
          chainId: chainId,
        }
        const priceUSD = await getPriceUSDForFallbackToken(
          newToken,
          tokensFromLifi,
        )
        if (priceUSD) {
          newToken.priceUSD = priceUSD
        }
        existingTokens.push(newToken)
      }
    }

    res.tokens[chainId] = existingTokens
  }
}

const getPriceUSDForFallbackToken = async (
  token: Token,
  tokensLifi: TokensResponse, // used for the prices
): Promise<string | undefined> => {
  try {
    if (token.symbol === "G$") {
      return await getGoodDollarPrice()
    } else if (
      token.chainId === Number(DOGE_CHAIN_ID) &&
      token.address === DOGE_NATIVE_ADDRESS
    ) {
      return getDOGEPriceFromBNB(tokensLifi)
    } else if (
      token.chainId === Number(CELO_CHAIN_ID) &&
      token.address === ZERO_ADDRESS
    ) {
      return getCeloPriceFromCELO(tokensLifi)
    }
  } catch (err: unknown) {
    console.warn(
      `Price for token: ${token.symbol} in chain: ${token.chainId} was not found`,
      err,
    )
  }
  return undefined
}

const getDOGEPriceFromBNB = (tokensLifi: TokensResponse): string => {
  let priceUSD: string | undefined = undefined
  const binancePeggedDogeAddress = "0xbA2aE424d960c26247Dd6c32edC70B295c744C43"
  for (const token of tokensLifi.tokens[BNB_CHAIN_ID]) {
    if (token.address === binancePeggedDogeAddress) {
      priceUSD = token.priceUSD
    }
  }
  if (!priceUSD) throw new Error("DOGE price not found in BNB chain")
  return priceUSD
}

const getCeloPriceFromCELO = (tokensLifi: TokensResponse): string => {
  let celoPrice: string | undefined = undefined
  for (const token of tokensLifi.tokens[CELO_CHAIN_ID]) {
    if (token.address.toLowerCase() === CELO_ADDRESS) {
      celoPrice = token.priceUSD
    }
  }
  if (celoPrice) celoPrice = celoPrice
  else throw new Error("CELO price not found")
  return celoPrice
}
