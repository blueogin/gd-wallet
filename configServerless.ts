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
  [1]: {
    url: "https://api.etherscan.io",
    nativeToken: {
      name: "Ethereum",
      decimals: 18,
      symbol: "ETH",
    },
    keys: {
      tokentx: process.env.LEDGER_ETH_KEY1,
      txlist: process.env.LEDGER_ETH_KEY2,
      txlistinternal: process.env.LEDGER_ETH_KEY3,
    },
  },
  [10]: {
    url: "https://api-optimistic.etherscan.io",
    nativeToken: {
      name: "Optimism",
      decimals: 18,
      symbol: "OP",
    },
    keys: {
      tokentx: process.env.LEDGER_OPTIMISM_KEY1,
      txlist: process.env.LEDGER_OPTIMISM_KEY2,
      txlistinternal: process.env.LEDGER_OPTIMISM_KEY3,
    },
  },
  [56]: {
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
  [122]: {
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
  [137]: {
    url: "https://api.polygonscan.com",
    nativeToken: {
      name: "Polygon",
      decimals: 18,
      symbol: "POL",
    },
    keys: {
      tokentx: process.env.LEDGER_POLYGON_KEY1,
      txlist: process.env.LEDGER_POLYGON_KEY2,
      txlistinternal: process.env.LEDGER_POLYGON_KEY3,
    },
  },
  [8453]: {
    url: "https://api.basescan.org",
    nativeToken: {
      name: "Base",
      decimals: 18,
      symbol: "BASE",
    },
    keys: {
      tokentx: process.env.LEDGER_BASE_KEY1,
      txlist: process.env.LEDGER_BASE_KEY2,
      txlistinternal: process.env.LEDGER_BASE_KEY3,
    },
  },
  [17000]: {
    url: "https://api-holesky.etherscan.io/",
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
  [42220]: {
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
  [11155111]: {
    url: "https://api-sepolia.etherscan.io/",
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
}
