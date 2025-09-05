import "server-only"

import {
  BASE_CHAIN_ID,
  BNB_CHAIN_ID,
  CELO_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  FUSE_CHAIN_ID,
  HOLESKY_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  POLYGON_CHAIN_ID,
  SEPOLIA_CHAIN_ID,
  XDC_CHAIN_ID,
} from "@/chain/chain-ids"
import type { SUPPORTED_FAMILIES } from "@/chain/provider/Bitcoin/types"

type MoonPayConfig = {
  apiKey: string | undefined
}

export const moonPayConfig: MoonPayConfig = {
  apiKey: process.env.MOONPAY_SECRET_KEY,
}

type NewsStreamConfig = {
  apiKey: string
  origin: string
  context: string
  tag?: string
}

type VercelConfig = {
  currentCommitGitSha: string
}

export const amplitudeConfig = {
  apiKey: process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY as string,
}

export const newVercelConfig: VercelConfig = {
  currentCommitGitSha: process.env.VERCEL_GIT_COMMIT_SHA as string,
}

export const newsStreamConfig: NewsStreamConfig = {
  origin: process.env.GOODDOLLAR_FEED_ORIGIN ?? "GoodDollar",
  context: process.env.GOODDOLLAR_FEED_CTX as string,
  tag: process.env.GOODDOLLAR_FEED_TAG,
  apiKey: process.env.GOODDOLLAR_FEED_API_KEY ?? "",
}

type DbConfig = {
  url: string
}

export const tokensDBConfig: DbConfig = {
  url: process.env.POSTGRES_TOKENS_DATABASE_URL as string,
}

type TatumConfig = {
  endpoint: string
  apiKey: string | undefined
  rpcUrl: string
}

export const tatumConfig: Record<SUPPORTED_FAMILIES, TatumConfig> = {
  BTC: {
    endpoint: "bitcoin",
    apiKey: process.env.TATUM_MAINNET_API_KEY,
    rpcUrl: "https://bitcoin-mainnet.gateway.tatum.io/",
  },
  BTC_TESTNET: {
    endpoint: "bitcoin-testnet",
    apiKey: process.env.TATUM_TESTNET_API_KEY,
    rpcUrl: "https://bitcoin-testnet.gateway.tatum.io/",
  },
  DOGE: {
    endpoint: "doge",
    apiKey: process.env.TATUM_MAINNET_API_KEY,
    rpcUrl: "https://doge-mainnet.gateway.tatum.io/",
  },
  DOGE_TESTNET: {
    endpoint: "doge-testnet",
    apiKey: process.env.TATUM_TESTNET_API_KEY,
    rpcUrl: "https://doge-testnet.gateway.tatum.io/",
  },
}

export const ledgerConfig: {
  [key: number]: {
    url: string
    nativeToken: {
      name: string
      decimals: number
      symbol: string
    }
    keys: {
      [key: string]: string | undefined
    }
    ubiAddress?: string
    topupAddress?: string
  }
} = {
  [ETHEREUM_CHAIN_ID]: {
    url:
      "https://eth-mainnet.g.alchemy.com/v2/" +
      process.env.ALCHEMY_SERVER_API_KEY,
    nativeToken: {
      name: "Ethereum",
      decimals: 18,
      symbol: "ETH",
    },
    keys: {},
  },
  [OPTIMISM_CHAIN_ID]: {
    url:
      "https://opt-mainnet.g.alchemy.com/v2/" +
      process.env.ALCHEMY_SERVER_API_KEY,
    nativeToken: {
      name: "Optimism",
      decimals: 18,
      symbol: "OP",
    },
    keys: {},
  },
  [BNB_CHAIN_ID]: {
    url: "https://api.bscscan.com",
    nativeToken: {
      name: "Binance Coin",
      decimals: 18,
      symbol: "BNB",
    },
    keys: {
      tokentx: process.env.LEDGER_BNB_KEY1,
      txlist: process.env.LEDGER_BNB_KEY2,
      txlistinternal: process.env.LEDGER_BNB_KEY3,
    },
  },
  [FUSE_CHAIN_ID]: {
    url: "https://explorer.fuse.io",
    nativeToken: {
      name: "Fuse",
      decimals: 18,
      symbol: "FUSE",
    },
    topupAddress: "0x01ab5966c1d742ae0cff7f14cc0f4d85156e83d9",
    keys: {
      tokentx: "",
      txlist: "",
      txlistinternal: "",
    },
  },
  [POLYGON_CHAIN_ID]: {
    url:
      "https://polygon-mainnet.g.alchemy.com/v2/" +
      process.env.ALCHEMY_SERVER_API_KEY,
    nativeToken: {
      name: "Polygon",
      decimals: 18,
      symbol: "POL",
    },
    keys: {},
  },
  [BASE_CHAIN_ID]: {
    url:
      "https://base-mainnet.g.alchemy.com/v2/" +
      process.env.ALCHEMY_SERVER_API_KEY,
    nativeToken: {
      name: "Base",
      decimals: 18,
      symbol: "BASE",
    },
    keys: {},
  },
  [HOLESKY_CHAIN_ID]: {
    url: "https://api-holesky.etherscan.io",
    nativeToken: {
      name: "Holesky",
      decimals: 18,
      symbol: "ETH",
    },
    keys: {
      tokentx: process.env.LEDGER_ETH_KEY1,
      txlist: process.env.LEDGER_ETH_KEY2,
      txlistinternal: process.env.LEDGER_ETH_KEY3,
    },
  },
  [CELO_CHAIN_ID]: {
    url: "https://api.celoscan.io",
    nativeToken: {
      name: "Celo",
      decimals: 18,
      symbol: "CELO",
    },
    ubiAddress: "0x43d72ff17701b2da814620735c39c620ce0ea4a1",
    topupAddress: "0x4f93fa058b03953c851efaa2e4fc5c34afdfab84",
    keys: {
      tokentx: process.env.LEDGER_CELO_KEY1,
      txlist: process.env.LEDGER_CELO_KEY2,
      txlistinternal: process.env.LEDGER_CELO_KEY3,
    },
  },
  [SEPOLIA_CHAIN_ID]: {
    url: "https://api-sepolia.etherscan.io",
    nativeToken: {
      name: "Sepolia",
      decimals: 18,
      symbol: "ETH",
    },
    keys: {
      tokentx: process.env.LEDGER_ETH_KEY1,
      txlist: process.env.LEDGER_ETH_KEY2,
      txlistinternal: process.env.LEDGER_ETH_KEY3,
    },
  },
  [XDC_CHAIN_ID]: {
    url: "https://api.etherscan.io/v2/",
    nativeToken: {
      name: "XDC",
      decimals: 18,
      symbol: "XDC",
    },
    keys: {
      tokentx: process.env.LEDGER_XDC_KEY1,
      txlist: process.env.LEDGER_XDC_KEY2,
      txlistinternal: process.env.LEDGER_XDC_KEY3,
    },
  },
}
