import { defineChain } from "viem"
import {
  base,
  celo,
  fuse,
  holesky,
  mainnet,
  opBNB,
  optimism,
  polygon,
  sepolia,
  xdc,
} from "viem/chains"

import { config } from "@/config"

import {
  BASE_CHAIN_ID,
  BITCOIN_CHAIN_ID,
  BITCOIN_TESTNET_CHAIN_ID,
  BNB_CHAIN_ID,
  CELO_CHAIN_ID,
  DOGE_CHAIN_ID,
  DOGE_TESTNET_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  FUSE_CHAIN_ID,
  HOLESKY_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  POLYGON_CHAIN_ID,
  SEPOLIA_CHAIN_ID,
  SOLANA_CHAIN_ID,
  SOLANA_DEVNET_CHAIN_ID,
  XDC_CHAIN_ID,
} from "./chain-ids"
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  type Chain,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
  EVM_FAMILY,
  SOLANA_DEVNET_FAMILY,
  SOLANA_FAMILY,
} from "./types"

export const ETHEREUM: Chain = {
  ...mainnet,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://etherscan.io/tx/",
    },
  },
}

export const OPTIMISM = {
  ...optimism,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://optimistic.etherscan.io/tx/",
    },
  },
}

export const XDC = {
  ...xdc,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://xdcscan.com/tx/",
    },
  },
}

export const BNB = {
  ...opBNB,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://bscscan.com/tx/",
    },
  },
}

export const FUSE = {
  ...fuse,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://explorer.fuse.io/tx/",
    },
  },
}

export const POLYGON = {
  ...polygon,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://polygonscan.com/tx/",
    },
  },
}

export const BASE = {
  ...base,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://basescan.org/tx/",
    },
  },
}

export const CELO = {
  ...celo,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://celoscan.io/tx/",
    },
  },
}

export const HOLESKY = {
  ...holesky,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://holesky.etherscan.io/tx/",
    },
  },
}

export const SEPOLIA = {
  ...sepolia,
  family: EVM_FAMILY,
  blockExplorers: {
    default: {
      name: "explorer",
      url: "https://sepolia.etherscan.io/tx/",
    },
  },
}

export const DOGE = {
  ...defineChain({
    id: DOGE_CHAIN_ID,
    name: "Doge",
    testnet: false,
    nativeCurrency: {
      name: "Doge",
      symbol: "DOGE",
      decimals: 8,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://blockexplorer.one/dogecoin/mainnet/tx/",
      },
    },
  }),
  family: DOGE_FAMILY,
}

export const DOGE_TESTNET = {
  ...defineChain({
    id: DOGE_TESTNET_CHAIN_ID,
    name: "Doge Testnet",
    testnet: true,
    nativeCurrency: {
      name: "Doge",
      symbol: "DOGE",
      decimals: 8,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://blockexplorer.one/dogecoin/testnet/tx/",
      },
    },
  }),
  family: DOGE_TESTNET_FAMILY,
}

export const BITCOIN = {
  ...defineChain({
    id: BITCOIN_CHAIN_ID,
    name: "Bitcoin",
    testnet: false,
    nativeCurrency: {
      name: "Bitcoin",
      symbol: "BTC",
      decimals: 8,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://mempool.space/tx/",
      },
    },
  }),
  family: BITCOIN_FAMILY,
}

export const BITCOIN_TESTNET = {
  ...defineChain({
    id: BITCOIN_TESTNET_CHAIN_ID,
    name: "Bitcoin Testnet",
    testnet: true,
    nativeCurrency: {
      name: "Bitcoin Testnet",
      symbol: "BTC",
      decimals: 8,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://mempool.space/testnet/tx/",
      },
    },
  }),
  family: BITCOIN_TESTNET_FAMILY,
}

export const SOLANA = {
  ...defineChain({
    id: SOLANA_CHAIN_ID,
    name: "Solana",
    testnet: false,
    nativeCurrency: {
      name: "Solana",
      symbol: "SOL",
      decimals: 9,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://explorer.solana.com/tx/",
      },
    },
  }),
  family: SOLANA_FAMILY,
}

export const SOLANA_DEVNET: Chain = {
  ...defineChain({
    id: SOLANA_DEVNET_CHAIN_ID,
    name: "Solana Devnet",
    testnet: true,
    nativeCurrency: {
      name: "Solana",
      symbol: "SOL",
      decimals: 9,
    },
    rpcUrls: {
      default: {
        http: [],
      },
    },
    blockExplorers: {
      default: {
        name: "explorer",
        url: "https://explorer.solana.com/tx/",
      },
    },
  }),
  family: SOLANA_DEVNET_FAMILY,
}

export const toExplorerUrl = (txHash: string, chainId: number | undefined) => {
  if (!chainId) {
    throw new Error("ChainId cannot be null")
  }
  const url = `${ALL.get(chainId)?.blockExplorers?.default.url}${txHash}`
  if (chainId === SOLANA_DEVNET_CHAIN_ID) {
    return `${url}?cluster=devnet`
  }

  return url
}

export const ALL = Object.freeze(
  new Map<number, Chain>([
    [ETHEREUM_CHAIN_ID, ETHEREUM],
    [OPTIMISM_CHAIN_ID, OPTIMISM],
    [BNB_CHAIN_ID, BNB],
    [XDC_CHAIN_ID, XDC],
    [FUSE_CHAIN_ID, FUSE],
    [POLYGON_CHAIN_ID, POLYGON],
    [CELO_CHAIN_ID, CELO],
    [HOLESKY_CHAIN_ID, HOLESKY],
    [SEPOLIA_CHAIN_ID, SEPOLIA],
    [BASE_CHAIN_ID, BASE],
    [DOGE_CHAIN_ID, DOGE],
    [DOGE_TESTNET_CHAIN_ID, DOGE_TESTNET],
    [BITCOIN_CHAIN_ID, BITCOIN],
    [BITCOIN_TESTNET_CHAIN_ID, BITCOIN_TESTNET],
    [SOLANA_CHAIN_ID, SOLANA],
    [SOLANA_DEVNET_CHAIN_ID, SOLANA_DEVNET],
  ]),
)

const MAINNETS = new Map<number, Chain>(
  Array.from(ALL).filter(([, chain]) => !chain.testnet),
)

export const AVAILABLE_CHAINS = config.includeTestnetTokens ? ALL : MAINNETS
export const AVAILABLE_EVM_CHAINS = new Map<number, Chain>(
  Array.from(AVAILABLE_CHAINS).filter(
    ([, chain]) => chain.custom?.family === EVM_FAMILY,
  ),
)
export const AVAILABLE_CHAINS_IDS = Array.from(AVAILABLE_CHAINS.keys()).sort()

export const getChainName = (chainId: number): string => {
  const chain = AVAILABLE_CHAINS.get(chainId)

  if (!chain) {
    throw new Error(`Chain ID '${chainId}' is not supported`)
  }
  return chain.name
}
