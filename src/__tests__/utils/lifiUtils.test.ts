/**
 * @jest-environment node
 */
import { ChainId, CoinKey, TokensResponse } from "@lifi/sdk"

import { modifyLiFiResponse } from "@/app/api/tokens/lifitUtils"
import { BNB_CHAIN_ID, ETHEREUM_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { BLACKLIST_TOKENS } from "@/app/api/tokens/blacklistTokens"
import { FALLBACK_TOKENS } from "@/app/api/tokens/fallbackTokens"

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

// I want these in the result no matter what
jest.mock("../../app/api/tokens/fallbackTokens", () => ({
  FALLBACK_TOKENS: new Map([
    [
      1,
      new Map([
        [
          "0x0000000000000000000000000000000000000000",
          {
            symbol: "ETH",
            decimals: 18,
            name: "ETH",
            logoURI:
              "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
          },
        ],
      ]),
    ],
    [
      30000000000001,
      new Map([
        [
          "dogecoin",
          {
            symbol: "DOGE",
            decimals: 18,
            name: "DOGE",
            priceUSD: "",
            logoURI:
              "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
          },
        ],
      ]),
    ],
  ]),
}))

describe("lifiUtils", () => {
  let mockLifiResponse: TokensResponse

  beforeEach(() => {
    mockLifiResponse = baseMockLifiResponse
  })

  describe("filterChainsUsingAvailableChains", () => {
    it("should filter out all chains that are not available", async () => {
      const res = await modifyLiFiResponse(mockLifiResponse)
      for (const chainId in res.tokens) {
        expect(AVAILABLE_CHAINS.get(parseInt(chainId))).toBeDefined()
      }
    })
    it("should not contain any blacklisted tokens", async () => {
      const res = await modifyLiFiResponse(mockLifiResponse)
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
      const res = await modifyLiFiResponse(mockLifiResponse)
      const addressInChains: Map<number, Map<string, boolean>> = new Map()

      for (const chainId in res.tokens) {
        const parsedId = parseInt(chainId)
        const tokensOfChain = res.tokens[chainId]
        addressInChains.set(
          parsedId,
          new Map(tokensOfChain.map((t) => [t.address.toLowerCase(), true])),
        )
      }

      for (const chainId in res.tokens) {
        // check if all the fallback tokens are in res.tokens
        const parsedId = parseInt(chainId)
        const fallbackTokensInChain = FALLBACK_TOKENS.get(parsedId)
        if (!fallbackTokensInChain) {
          continue
        }

        for (const [address] of fallbackTokensInChain.entries()) {
          const addresses = addressInChains.get(parsedId)
          expect(addresses?.has(address.toLowerCase())).toBeTruthy()
        }
      }
    })
    it("all tokens should have a price", async () => {
      const res = await modifyLiFiResponse(mockLifiResponse)
      for (const chainId in res.tokens) {
        const parseId = parseInt(chainId)
        const tokensInChain = res.tokens[parseId]
        for (const token of tokensInChain) {
          if (token.address === "dogecoin") {
            expect(token.priceUSD).toBe(
              baseMockLifiResponse.tokens[BNB_CHAIN_ID][0].priceUSD,
            )
          }
          if (token.address === "0x67c5870b4a41d4ebef24d2456547a03f1f3e094b") {
            expect(token.priceUSD).toBe(
              baseMockLifiResponse.tokens[ETHEREUM_CHAIN_ID][1].priceUSD,
            )
          }
        }
      }
    })
  })
})

const baseMockLifiResponse = {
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
    "9999": [],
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
