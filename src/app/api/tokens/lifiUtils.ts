import type { Token, TokensResponse } from "@lifi/sdk"

import { getFileFromStorage, updateCache } from "../storage/vercelStorage"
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

export const getTokensFromLiFi = async (): Promise<TokensResponse | null> => {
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
  return null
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
    if (res == null) {
      console.error(`Cache was found null in getTokensFromCache`)
    }

    return res
  }

export const getTokensResponse = async (
  tokensFromLifi: TokensResponse | null,
  tokensFromCache: TokensResponseWithTimestamps | null,
): Promise<TokensResponseWithTimestamps> => {
  const statsBefore = tokensFromLifi ? extractTokensStats(tokensFromLifi) : []

  const tokens = mergeTokensWithCache(tokensFromCache, tokensFromLifi)
  await updateCache(tokens)

  mutateRemoveNotAvailableChains(tokens)
  mutateRemoveOldPrices(tokens)

  await mutateAddFallbackTokens(tokens)
  mutateApplyBlacklist(tokens)

  const statsAfter = extractTokensStats(tokens)

  capture({
    type: AnalyticsEventTypes.TokensSavedPerChain,
    chainsBefore: statsBefore,
    chainsAfter: statsAfter,
  })

  return tokens
}

const extractTokensStats = (data: TokensResponse): ChainStats[] => {
  const res: ChainStats[] = []
  for (const chainId in data.tokens) {
    const parsedId = parseInt(chainId)
    res.push({ chainId: parsedId, numberOfTokens: data.tokens[chainId].length })
  }
  return res
}

function mergeTokensWithCache(
  cachedTokens: TokensResponseWithTimestamps | null,
  freshData: TokensResponse | null,
): TokensResponseWithTimestamps {
  const now = Date.now()
  const res: TokensResponseWithTimestamps = {
    tokens: {},
    chainUpdateTimestampMS: {},
  }

  //Add all fresh tokens
  if (freshData) {
    Object.entries(freshData.tokens).forEach(([chainId, tokens]) => {
      const parsedID = parseInt(chainId)
      res.tokens[parsedID] = tokens
      res.chainUpdateTimestampMS[parsedID] = now
    })
  }

  //Add cached tokens for the rest
  if (cachedTokens) {
    Object.entries(cachedTokens.tokens).forEach(([chainId, tokens]) => {
      const parsedID = parseInt(chainId)
      if (!res.tokens[parsedID]) {
        res.tokens[parsedID] = tokens
        res.chainUpdateTimestampMS[parsedID] =
          cachedTokens.chainUpdateTimestampMS[parsedID]
      }
    })
  }
  return res
}

function mutateRemoveOldPrices(tokens: TokensResponseWithTimestamps) {
  const now = Date.now()
  for (const chainId in tokens.tokens) {
    const parsedId = parseInt(chainId)

    const tokensForChain = tokens.tokens[parsedId] ?? []
    const lastUpdated = tokens.chainUpdateTimestampMS[parsedId] ?? 0

    if (now - lastUpdated > MS_IN_A_DAY) {
      for (const token of tokensForChain) {
        token.priceUSD = ""
      }
      continue
    }
  }
}

function mutateRemoveNotAvailableChains(tokens: TokensResponseWithTimestamps) {
  Object.keys(tokens.tokens).forEach((chainId) => {
    const parsedChainId = parseInt(chainId)
    if (!AVAILABLE_CHAINS.get(parsedChainId)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete tokens.tokens[parsedChainId]
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete tokens.chainUpdateTimestampMS[parsedChainId]
    }
  })
}

async function mutateAddFallbackTokens(tokens: TokensResponseWithTimestamps) {
  for (const [chainId, fallbackTokensForChain] of FALLBACK_TOKENS.entries()) {
    if (!AVAILABLE_CHAINS.get(chainId)) {
      continue
    }
    const tokensForChain = tokens.tokens[chainId] ?? []
    const existingAddresses = new Set(
      tokensForChain.map((t) => t.address.toLowerCase()),
    )

    for (const [
      fallbackAddress,
      fallbackTokenInfo,
    ] of fallbackTokensForChain.entries()) {
      if (existingAddresses.has(fallbackAddress.toLowerCase())) {
        continue
      }

      const token: Token = {
        priceUSD: "",
        ...fallbackTokenInfo,
        address: fallbackAddress,
        chainId: chainId,
      }

      const fallbackPrice = await getPriceUSDForFallbackToken(token, tokens)
      if (fallbackPrice) {
        token.priceUSD = fallbackPrice
      }
      tokensForChain.push(token)
    }
    tokens.tokens[chainId] = tokensForChain
  }
}

function mutateApplyBlacklist(tokens: TokensResponseWithTimestamps) {
  for (const [chainId, blacklistTokensForChain] of BLACKLIST_TOKENS.entries()) {
    const tokensForChain = tokens.tokens[chainId]
    if (!tokensForChain) {
      continue
    }
    const result = tokensForChain.filter((token: Token) => {
      const isBlacklisted =
        blacklistTokensForChain.has(token.address) ||
        blacklistTokensForChain.has(token.address.toLowerCase())
      return !isBlacklisted
    })
    tokens.tokens[chainId] = result
  }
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
