
import { CoinKey, TokensResponse } from "@lifi/sdk";
import "../../app/api/tokens/lifiUtils"
import { getTokensFromLiFi } from "../../app/api/tokens/lifiUtils";
import { init, track } from '@amplitude/analytics-node';
import { getFileFromStorage, updateCache } from "../../app/api/storage/vercelStorage";

jest.mock('../../stores/lifiChainsStore', () => ({
    lifiChainsStore: {
        chainsIds: Promise.resolve([1]),
    },
}));

jest.mock('@amplitude/analytics-node', () => ({
    init: jest.fn(),
    track: jest.fn(),
}));

jest.mock("../../app/api/storage/vercelStorage", () => ({
    getFileFromStorage: jest.fn(),
    updateCache: jest.fn()
}))

describe("testing getTokensFromLiFi", () => {
    let mockLifiResponse: TokensResponse
    let mockCacheResponse: TokensResponse

    beforeAll(() => {
        (updateCache as jest.Mock).mockImplementation(() => { })
    })

    beforeEach(() => {
        mockLifiResponse = JSON.parse(JSON.stringify(baseMockLifiResponse));
        mockCacheResponse = JSON.parse(JSON.stringify(baseCacheContent));

        (global.fetch as jest.Mock)?.mockClear();
        (init as jest.Mock).mockClear();
        (track as jest.Mock).mockClear();
        (getFileFromStorage as jest.Mock).mockResolvedValue(mockCacheResponse);
    })
    it("LiFi returns the tokens as intended", async () => {
        global.fetch = jest.fn().mockResolvedValue({
            status: 200,
            json: jest.fn().mockResolvedValue(mockLifiResponse),
        });
        const result = await getTokensFromLiFi()
        expect(global.fetch).toHaveBeenCalledTimes(1)
        expect(result).toBe(mockLifiResponse)
    })
    it("Retry must be called three times before giving an answer", async () => {
        (global.fetch as jest.Mock).mockResolvedValueOnce({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
        });

        // Mock the second call to fetch to simulate another server error.
        (global.fetch as jest.Mock).mockResolvedValueOnce({
            ok: false,
            status: 502,
            statusText: 'Bad Gateway',
        });

        // Mock the third call to fetch to return a successful response.
        (global.fetch as jest.Mock).mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: jest.fn().mockResolvedValue(mockLifiResponse),
        });

        const result = await getTokensFromLiFi()
        expect(global.fetch).toHaveBeenCalledTimes(3)
        expect(result).toBe(mockLifiResponse)
    }, 10000)
    it("LiFi returns a 400 status", async () => {
        global.fetch = jest.fn().mockResolvedValue({
            status: 400,
        });
        const result = await getTokensFromLiFi()
        expect(result).toBeUndefined()
    }, 10000)
})

const baseMockLifiResponse: TokensResponse = {
    tokens: {
        "1": [
            {
                "chainId": 1,
                "address": "0x0000000000000000000000000000000000000000",
                "symbol": "ETH",
                "name": "ETH",
                "decimals": 18,
                "priceUSD": "2263.25873",
                "coinKey": CoinKey.ETH,
                "logoURI": "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png"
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
        ],
    },
}

const baseCacheContent: TokensResponse = {
    tokens: {
        "10": [
            {
                "chainId": 10,
                "address": "0x0000000000000000000000000000000000000000",
                "symbol": "ETH",
                "name": "ETH",
                "decimals": 18,
                "priceUSD": "2263.25873",
                "coinKey": CoinKey.ETH,
                "logoURI": "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png"
            }
        ],
    },
}