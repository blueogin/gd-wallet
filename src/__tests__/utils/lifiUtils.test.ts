/**
 * @jest-environment node
 */
import { ChainId, CoinKey, TokensResponse } from "@lifi/sdk"

import { getGoodDollarPrice } from "../../app/api/tokens/onChainGoodDollarPrice"
import {
  getFileFromStorage,
  updateCache,
} from "@/app/api/storage/vercelStorage"
import { BLACKLIST_TOKENS } from "@/app/api/tokens/blacklistTokens"
import { FALLBACK_TOKENS } from "@/app/api/tokens/fallbackTokens"
import { getTokensResponse } from "@/app/api/tokens/lifiUtils"
import { TokensResponseWithTimestamps } from "@/app/api/tokens/route"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { config } from "@/config"
import { lifiChainsStore } from "@/stores/lifiChainsStore"

jest.useFakeTimers()

jest.mock("../../app/api/tokens/onChainGoodDollarPrice", () => ({
  getGoodDollarPrice: jest.fn(),
}))

jest.mock("../../app/api/tokens/blacklistTokens", () => ({
  BLACKLIST_TOKENS: new Map([
    [
      ChainId.POL,
      new Set([
        "0x07b1d6c3f66f800a8e6274a3c5331f76e7b58c39",
        "0x191bbe4fa88617700fc9d2f29c34151f32deeab7",
        "0x825f8430d24ddd2024e7334197b7dc593193608d",
        "0x950ddb91842c58814ed4ee7077ce35632225797e",
        "0xb4e073b6030691abc0abba383aff2098d90279aa",
      ]),
    ],
    [ChainId.CEL, new Set(["0x471ece3750da237f93b8e339c536989b8978a438"])],
  ]),
}))

jest.mock("../../app/api/storage/vercelStorage", () => ({
  ...jest.requireActual("../../app/api/storage/vercelStorage"),
  getFileFromStorage: jest.fn(),
  updateCache: jest.fn(),
}))

jest.mock("@amplitude/analytics-node", () => ({
  init: jest.fn(),
  track: jest.fn(),
}))

jest.mock("../../app/api/tracking/amplitude", () => ({
  capture: jest.fn(),
}))

describe("lifiUtils", () => {
  let mockLifiResponse: TokensResponse
  let mockStorageResponse: TokensResponseWithTimestamps

  beforeEach(() => {
    ;(getFileFromStorage as jest.Mock).mockClear()

    mockLifiResponse = JSON.parse(JSON.stringify(baseMockLifiResponse))
    mockStorageResponse = JSON.parse(JSON.stringify(baseStorageResponse))
    ;(getFileFromStorage as jest.Mock).mockResolvedValue(mockStorageResponse)
    ;(getGoodDollarPrice as jest.Mock).mockResolvedValue(0.000001)
    ;(updateCache as jest.Mock).mockResolvedValue(() => {})
  })

  describe("filterChainsUsingAvailableChains", () => {
    it("should filter out all chains that are not available", async () => {
      const res = await getTokensResponse(mockLifiResponse, mockStorageResponse)
      for (const chainId in res.tokens) {
        expect(AVAILABLE_CHAINS.get(parseInt(chainId))).toBeDefined()
      }
    })
    it("should not contain any blacklisted tokens", async () => {
      const res = await getTokensResponse(mockLifiResponse, mockStorageResponse)
      for (const chainId in res.tokens) {
        const parsedId = parseInt(chainId)
        const tokensInChain = res.tokens[chainId]
        const blacklistOfChain = BLACKLIST_TOKENS.get(parsedId)
        for (const token of tokensInChain) {
          expect(blacklistOfChain?.has(token.address)).toBeFalsy()
        }
      }
    })
    it("should contains all fallback chains/tokens", async () => {
      const supportedChains = await lifiChainsStore.chainsIds
      const c = config.lifiConfig
      const intersection = supportedChains.filter((chainId) =>
        (c.chainIds as number[]).includes(chainId),
      )
      const params = new URLSearchParams()
      params.set("chains", intersection.join(","))
      params.set("chainTypes", c.chainTypes.join(","))
      const url = c.apiUrl + "/tokens?" + params.toString()

      const liFiAPIResponse = await fetch(url)
      if (liFiAPIResponse.status >= 400) {
        throw Error(
          `lifi getTokens request http error code: ${liFiAPIResponse.status}`,
        )
      }
      const lifiParsedResponse =
        (await liFiAPIResponse.json()) as TokensResponse
      const res = await getTokensResponse(
        lifiParsedResponse,
        mockStorageResponse,
      )
      const symbols: Map<number, Map<string, boolean>> = new Map()

      for (const chainId in res.tokens) {
        const parsedId = parseInt(chainId)
        const tokensOfChain = res.tokens[chainId]
        symbols.set(
          parsedId,
          new Map(tokensOfChain.map((t) => [t.symbol, true])),
        )
      }

      for (const [chainId, tokens] of FALLBACK_TOKENS) {
        tokens.forEach((t) => {
          const chain = symbols.get(chainId)
          if (chain) expect(chain.has(t.symbol)).toBeTruthy()
        })
      }
    })
  })
  describe("testing updatePrices", () => {
    it("the price of chains not being updated in the last 24H should be removed", async () => {
      const MOCK_CURRENT_TIME = 1750716000000
      jest.setSystemTime(new Date(MOCK_CURRENT_TIME))
      const res = await getTokensResponse(mockLifiResponse, mockStorageResponse)
      const chainWithStripedPrices = res.tokens[10]
      expect(chainWithStripedPrices.length).toBeGreaterThan(0)
      expect(chainWithStripedPrices[0]).toBeDefined()
      expect(chainWithStripedPrices[0].priceUSD).toBe("")
    })
    it("if a chain was dropped from LiFi, include the cached version to return to the client", async () => {
      const MOCK_CURRENT_TIME = 1750716000000
      jest.setSystemTime(new Date(MOCK_CURRENT_TIME))
      const res = await getTokensResponse(mockLifiResponse, mockStorageResponse)
      const chainToCheck = res.tokens[10]
      expect(chainToCheck).toBeDefined()
      if (res.chainUpdateTimestampMS)
        expect(res.chainUpdateTimestampMS[10]).toBe(1750000000000) // the time MUST not be updated
    })
  })
})

const baseMockLifiResponse: TokensResponse = {
  tokens: {
    "1": [
      {
        chainId: 1,
        address: "0x0000000000000000000000000000000000000000",
        symbol: "ETH",
        name: "ETH",
        decimals: 18,
        priceUSD: "2263.25873",
        coinKey: CoinKey.ETH,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
      },
      {
        chainId: 1,
        address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
        symbol: "WETH",
        name: "WETH",
        decimals: 18,
        priceUSD: "2536.24",
        coinKey: CoinKey.WETH,
        logoURI:
          "https://static.debank.com/image/eth_token/logo_url/0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2/61844453e63cf81301f845d7864236f6.png",
      },
      {
        chainId: 1,
        address: "0x67c5870b4a41d4ebef24d2456547a03f1f3e094b",
        symbol: "G$",
        decimals: 2,
        name: "GoodDollar",
        coinKey: CoinKey.G,
        priceUSD: "0.000085",
        logoURI:
          "https://static.debank.com/image/fuse_token/logo_url/0x495d133b938596c9984d462f007b676bdc57ecec/9c4d096f43ca141571deb30794e69b77.png",
      },
    ],
    "42220": [
      {
        chainId: 42220,
        address: "0x471EcE3750Da237f93B8E339c536989b8978a438",
        symbol: "CELO",
        name: "Celo native asset",
        decimals: 18,
        priceUSD: "0.26194201",
        coinKey: CoinKey.CELO,
        logoURI: "https://s2.coinmarketcap.com/static/img/coins/64x64/5567.png",
      },
      {
        chainId: 42220,
        address: "0x471ecE3750da237f93b8e339c536989b8978a438",
        symbol: "USDT",
        name: "USDT",
        decimals: 6,
        priceUSD: "1.000165",
        coinKey: CoinKey.USDT,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png",
      },
      {
        chainId: 42220,
        address: "0x7F5c764cBc14f9669B88837ca1490cCa17c31607",
        symbol: "USDC.e",
        name: "Bridged USD Coin",
        decimals: 6,
        priceUSD: "0.9999",
        coinKey: CoinKey.USDCe,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      },
    ],
    "137": [
      {
        chainId: 137,
        address: "0x950ddb91842c58814ed4ee7077ce35632225799e",
        symbol: "USDT",
        name: "USDT",
        decimals: 6,
        priceUSD: "1.000165",
        coinKey: CoinKey.USDT,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png",
      },
      {
        chainId: 137,
        address: "0x07b1d6c3f66f800a8e6274a3c5331f76e7b58c39",
        symbol: "USDC.e",
        name: "Banned Bridged USD Coin",
        decimals: 6,
        priceUSD: "0.9999",
        coinKey: CoinKey.USDCe,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      },
    ],
    "56": [
      {
        chainId: 56,
        address: "0xbA2aE424d960c26247Dd6c32edC70B295c744C43",
        symbol: "DOGE",
        name: "Dogecoin",
        decimals: 8,
        priceUSD: "0.16877567831449347",
        coinKey: CoinKey.DOGE,
        logoURI:
          "https://static.debank.com/image/bsc_token/logo_url/0xba2ae424d960c26247dd6c32edc70b295c744c43/5fb1f729987d700cd736b6990e164b50.png",
      },
    ],
  },
}
const baseStorageResponse: TokensResponseWithTimestamps = {
  chainUpdateTimestampMS: {
    "1": 1750629600000,
    "42220": 1750629600000,
    "137": 1750629600000,
    "56": 1750629600000,
    "10": 1750000000000,
  },
  tokens: {
    "1": [
      {
        chainId: 1,
        address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
        symbol: "WETH",
        name: "WETH",
        decimals: 18,
        priceUSD: "2536.24",
        coinKey: CoinKey.WETH,
        logoURI:
          "https://static.debank.com/image/eth_token/logo_url/0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2/61844453e63cf81301f845d7864236f6.png",
      },
      {
        chainId: 1,
        address: "0x67c5870b4a41d4ebef24d2456547a03f1f3e094b",
        symbol: "G$",
        decimals: 2,
        name: "GoodDollar",
        coinKey: CoinKey.G,
        priceUSD: "0.000085",
        logoURI:
          "https://static.debank.com/image/fuse_token/logo_url/0x495d133b938596c9984d462f007b676bdc57ecec/9c4d096f43ca141571deb30794e69b77.png",
      },
    ],
    "42220": [
      {
        chainId: 42220,
        address: "0x7F5c764cBc14f9669B88837ca1490cCa17c31607",
        symbol: "USDC.e",
        name: "Bridged USD Coin",
        decimals: 6,
        priceUSD: "0.9999",
        coinKey: CoinKey.USDCe,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      },
    ],
    "137": [
      {
        chainId: 137,
        address: "0x950ddb91842c58814ed4ee7077ce35632225799e",
        symbol: "USDT",
        name: "USDT",
        decimals: 6,
        priceUSD: "1.000165",
        coinKey: CoinKey.USDT,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png",
      },
      {
        chainId: 137,
        address: "0x000006c3f66f800a8e6274a3c5331f76e7b58c39",
        symbol: "CNAS",
        name: "Coin to stripe the price of",
        decimals: 6,
        priceUSD: "0.9999",
        coinKey: CoinKey.USDCe,
        logoURI:
          "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      },
    ],
    "56": [
      {
        chainId: 56,
        address: "0xbA2aE424d960c26247Dd6c32edC70B295c744C43",
        symbol: "DOGE",
        name: "Dogecoin",
        decimals: 8,
        priceUSD: "0.16877567831449347",
        coinKey: CoinKey.DOGE,
        logoURI:
          "https://static.debank.com/image/bsc_token/logo_url/0xba2ae424d960c26247dd6c32edc70b295c744c43/5fb1f729987d700cd736b6990e164b50.png",
      },
    ],
    // 10 MUST be included in the client response from the cache
    "10": [
      {
        chainId: 10,
        address: "0xbA2aE424d960c26247Dd6c32edC70B295c744C43",
        symbol: "DOGE",
        name: "Dogecoin",
        decimals: 8,
        priceUSD: "0.16877567831449347",
        coinKey: CoinKey.DOGE,
        logoURI:
          "https://static.debank.com/image/bsc_token/logo_url/0xba2ae424d960c26247dd6c32edc70b295c744c43/5fb1f729987d700cd736b6990e164b50.png",
      },
    ],
  },
}
