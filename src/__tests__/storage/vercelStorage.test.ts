import { updateCache } from '@/app/api/storage/vercelStorage';
import { CoinKey, TokensResponse } from '@lifi/sdk';
import { put, type PutBlobResult } from '@vercel/blob';
import { promises as fs } from 'fs';

jest.mock('@vercel/blob', () => ({
    put: jest.fn(),
}));

describe('saveDataIntoStorage', () => {

    beforeEach(() => {
        (put as jest.Mock).mockClear();
        jest.resetModules()
    })
    describe('updateCache', () => {
        it('should call put with a serialisable object', async () => {
            const storagePath = 'lifi/tokens'
            const mockData: TokensResponse = baseMockLifiResponse
            const mockPutResult: PutBlobResult = {
                url: `https://.../${storagePath}`,
                pathname: storagePath,
                contentType: 'application/json',
                downloadUrl: 'https://.../${storagePath}',
                contentDisposition: 'attachment; filename="my-test-data.json"',
            };
            (put as jest.Mock).mockResolvedValue(mockPutResult)
            await updateCache(mockData)
            const path = process.cwd() + '/src/app/api/storage/local_cache.json'
            const file = await fs.readFile(path, 'utf8')
            const parsedContent = JSON.parse(file)
            expect(parsedContent).toBeDefined()
        })
        it('calls the put function if we are not in development', async () => {
            jest.mock('../../../config', () => ({
                config: {
                    env: 'production',
                },
            }));
            const { updateCache } = await import('@/app/api/storage/vercelStorage');
            const { put } = await import("@vercel/blob");

            await updateCache(baseMockLifiResponse);
            expect(put).toHaveBeenCalledTimes(1)
        })

        it('must throw error with non serializable objects', async () => {
            const mockData = { bigNumber: BigInt(99999999) }
            await expect(updateCache(mockData)).rejects.toThrow()
        })
    })

    describe('getFileFromStorage', () => {
        it('reads the cache from vercel blob', async () => {
            global.fetch = jest.fn(() =>
                Promise.resolve({
                    status: 200,
                    json: () => Promise.resolve({ ...baseMockLifiResponse, status: 200 }),
                }),
            ) as jest.Mock;
            jest.mock('../../../config', () => ({
                config: {
                    env: 'production',
                    vercelStorage: {
                        baseUrl: ''
                    }
                },
            }));
            const { getFileFromStorage } = await import('@/app/api/storage/vercelStorage');
            await getFileFromStorage()
            expect(fetch).toHaveBeenCalledTimes(1)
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