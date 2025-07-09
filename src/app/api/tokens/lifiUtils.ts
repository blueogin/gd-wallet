import { Token, TokensResponse } from "@lifi/sdk"

import { getFileFromStorage } from "../storage/vercelStorage"
import { capture } from "../tracking/amplitude"
import { BLACKLIST_TOKENS } from "./blacklistTokens"
import { FALLBACK_TOKENS } from "./fallbackTokens"
import { TokensResponseWithTimestamps } from "./route"
import { AnalyticsEventTypes, ChainStats } from "@/analytics/types"
import { getGoodDollarPrice } from "@/app/api/tokens/onChainGoodDollarPrice"
import { BNB_CHAIN_ID, CELO_CHAIN_ID, DOGE_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { config } from "@/config"
import { CELO_ADDRESS, DOGE_NATIVE_ADDRESS, ZERO_ADDRESS } from "@/ethers-utils"
import { lifiChainsStore } from "@/stores/lifiChainsStore"

export const MS_IN_AN_HOUR = 3_600_000
export const MS_IN_A_DAY = 24 * MS_IN_AN_HOUR
const RETRY_DELAY_IN_MS = 1000

export const getTokensFromLiFi = async (): Promise<
  TokensResponse | undefined
> => {
  try {
    const supportedChains = await lifiChainsStore.chainsIds
    const c = config.lifiConfig
    const intersection = supportedChains.filter((chainId) =>
      (c.chainIds as number[]).includes(chainId),
    )

    const params = new URLSearchParams()
    params.set("chains", intersection.join(","))
    params.set("chainTypes", c.chainTypes.join(","))
    const url = c.apiUrl + "/tokens?" + params.toString()

    const liFiAPIResponse = await fetchWithRetry(url, RETRY_DELAY_IN_MS)
    if (!liFiAPIResponse) {
      throw Error(`lifi API were unreachable`)
    }

    const parsedData = await liFiAPIResponse.json()

    return parsedData as TokensResponse
  } catch (e: unknown) {
    console.warn(e)
  }
  return undefined
}

const fetchWithRetry = async (
  url: string,
  delayInMs: number,
  attempts = 5,
): Promise<Response | undefined> => {
  if (attempts === 0) return undefined

  const response: Response = await fetch(url)
  if (response.status === 200) return response

  await new Promise((resolve) => setTimeout(resolve, delayInMs))
  return fetchWithRetry(url, delayInMs, attempts - 1)
}

export const getTokensFromCache =
  async (): Promise<TokensResponseWithTimestamps | null> => {
    const res = await getFileFromStorage<TokensResponseWithTimestamps>()
    if (res == null) console.error(`Cache was found null in getTokensFromCache`)

    return res
  }

export const modifyLiFiResponse = async (
  tokensFromLifi: TokensResponse,
): Promise<TokensResponseWithTimestamps> => {
  const statsBefore = extractTokensStats(tokensFromLifi)
  const tokensInCache = await getTokensFromCache()
  const merged = mergeChainsWithCache(tokensInCache, tokensFromLifi)
  const withOnlyAvailableChains = removeNotAvailableChains(merged)
  const withFallbackTokens = await addFallbackTokens(withOnlyAvailableChains)
  const withoutBlacklistedTokens = applyBlacklist(withFallbackTokens)
  const withoutStalePrice = stripPricesForOldChains(
    withoutBlacklistedTokens,
    tokensInCache,
  )
  const statsAfter = extractTokensStats(withoutStalePrice)

  capture({
    type: AnalyticsEventTypes.TokensSavedPerChain,
    chainsBefore: statsBefore,
    chainsAfter: statsAfter,
  })

  return withoutStalePrice
}

const extractTokensStats = (data: TokensResponse): ChainStats[] => {
  const res: ChainStats[] = []
  for (const chainId in data.tokens) {
    const parsedId = parseInt(chainId)
    res.push({ chainId: parsedId, numberOfTokens: data.tokens[chainId].length })
  }
  return res
}

function mergeChainsWithCache(
  cachedTokens: TokensResponseWithTimestamps | null,
  freshData: TokensResponse,
): TokensResponseWithTimestamps {
  const now = Date.now()
  const res: TokensResponseWithTimestamps = {
    tokens: {},
    chainUpdateTimestampMS: {},
  }

  if (!cachedTokens) {
    for (const chainIdStr in freshData.tokens) {
      const chainId = parseInt(chainIdStr)
      res.tokens[chainId] = [...freshData.tokens[chainId]]
      res.chainUpdateTimestampMS[chainId] = now
    }
    return res
  }

  const allChainIds = new Set([
    ...Array.from(Object.keys(freshData.tokens)),
    ...Array.from(Object.keys(cachedTokens.tokens)),
  ])

  for (const chainId of allChainIds) {
    const parsedID = parseInt(chainId)
    const chainFoundInFreshData = freshData.tokens[parsedID]

    if (chainFoundInFreshData) {
      res.tokens[parsedID] = freshData.tokens[parsedID]
      if (res.chainUpdateTimestampMS) res.chainUpdateTimestampMS[parsedID] = now
    } else {
      res.tokens[parsedID] = cachedTokens.tokens[parsedID]
      if (res.chainUpdateTimestampMS && cachedTokens.chainUpdateTimestampMS)
        res.chainUpdateTimestampMS[parsedID] =
          cachedTokens.chainUpdateTimestampMS[parsedID]
    }
  }

  return res
}

function stripPricesForOldChains(
  tokens: TokensResponseWithTimestamps,
  cachedTokens: TokensResponseWithTimestamps | null,
): TokensResponseWithTimestamps {
  const now = Date.now()
  const res: TokensResponseWithTimestamps = {
    tokens: {},
    chainUpdateTimestampMS: tokens.chainUpdateTimestampMS,
  }

  if (!cachedTokens) return tokens

  for (const chainId in tokens.tokens) {
    const parsedId = parseInt(chainId)
    const tokensForChain = tokens.tokens[parsedId] ?? []

    if (
      cachedTokens.chainUpdateTimestampMS &&
      cachedTokens.chainUpdateTimestampMS[parsedId]
    ) {
      if (now - cachedTokens.chainUpdateTimestampMS[parsedId] > MS_IN_A_DAY) {
        for (const token of tokensForChain) {
          token.priceUSD = ""
        }
      }
    }

    res.tokens[parsedId] = tokensForChain
  }

  return res
}

function removeNotAvailableChains(merged: TokensResponseWithTimestamps) {
  const res: TokensResponseWithTimestamps = {
    tokens: {},
    chainUpdateTimestampMS: merged.chainUpdateTimestampMS,
  }

  for (const chainId in merged.tokens) {
    const parsedChainId = parseInt(chainId)
    if (!AVAILABLE_CHAINS.get(parsedChainId)) {
      continue
    }

    res.tokens[chainId] = merged.tokens[chainId]
  }

  return res
}

function applyBlacklist(withOnlyAvailableChains: TokensResponseWithTimestamps) {
  const res: TokensResponseWithTimestamps = {
    tokens: {},
    chainUpdateTimestampMS: withOnlyAvailableChains.chainUpdateTimestampMS,
  }

  for (const chainId in withOnlyAvailableChains.tokens) {
    const parsedChainId = parseInt(chainId)
    const chainBlacklist = BLACKLIST_TOKENS.get(parsedChainId)

    if (chainBlacklist) {
      res.tokens[parsedChainId] = withOnlyAvailableChains.tokens[
        parsedChainId
      ].filter((token: Token) => {
        const isBlacklisted =
          chainBlacklist.has(token.address) ||
          chainBlacklist.has(token.address.toLowerCase())

        return !isBlacklisted
      })
    } else {
      res.tokens[parsedChainId] = [
        ...withOnlyAvailableChains.tokens[parsedChainId],
      ]
    }
  }

  return res
}

async function addFallbackTokens(
  withoutBlacklistedTokens: TokensResponseWithTimestamps,
) {
  const res: TokensResponseWithTimestamps = {
    tokens: withoutBlacklistedTokens.tokens,
    chainUpdateTimestampMS: withoutBlacklistedTokens.chainUpdateTimestampMS,
  }

  for (const [chainId, fallbackTokensForChain] of FALLBACK_TOKENS.entries()) {
    if (!AVAILABLE_CHAINS.get(chainId)) {
      continue
    }
    const existingTokens = withoutBlacklistedTokens.tokens[chainId] ?? []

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
          withoutBlacklistedTokens,
        )
        if (priceUSD) {
          newToken.priceUSD = priceUSD
        }
        existingTokens.push(newToken)
      }
    }

    res.tokens[chainId] = existingTokens
  }

  return res
}

const getPriceUSDForFallbackToken = async (
  token: Token,
  tokensLifi: TokensResponse,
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
    if (
      token.address.toLowerCase() === binancePeggedDogeAddress.toLowerCase()
    ) {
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
