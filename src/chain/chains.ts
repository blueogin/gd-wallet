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
import type { Chain } from "./types"
import { config } from "@/config"

export const ETHEREUM: Chain = {
  id: ETHEREUM_CHAIN_ID,
  family: "EVM",
  name: "Ethereum",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://etherscan.io/tx/${txHash}`,
}

export const OPTIMISM: Chain = {
  id: OPTIMISM_CHAIN_ID,
  family: "EVM",
  name: "Optimism",
  isTestnet: false,
  toExplorerUrl: (txHash: string) =>
    `https://optimistic.etherscan.io/tx/${txHash}`,
}

export const XDC: Chain = {
  id: XDC_CHAIN_ID,
  family: "EVM",
  name: "XDC",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://xdcscan.com/tx/${txHash}`,
}

export const BNB: Chain = {
  id: BNB_CHAIN_ID,
  family: "EVM",
  name: "BNB",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://bscscan.com/tx/${txHash}`,
}

export const FUSE: Chain = {
  id: FUSE_CHAIN_ID,
  family: "EVM",
  name: "Fuse",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://explorer.fuse.io/tx/${txHash}`,
}

export const POLYGON: Chain = {
  id: POLYGON_CHAIN_ID,
  family: "EVM",
  name: "Polygon",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://polygonscan.com/tx/${txHash}`,
}

export const BASE: Chain = {
  id: BASE_CHAIN_ID,
  family: "EVM",
  name: "Base",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://basescan.org/tx/${txHash}`,
}

export const CELO: Chain = {
  id: CELO_CHAIN_ID,
  family: "EVM",
  name: "Celo",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://celoscan.io/tx/${txHash}`,
}

export const HOLESKY: Chain = {
  id: HOLESKY_CHAIN_ID,
  family: "EVM",
  name: "Holesky",
  isTestnet: true,
  toExplorerUrl: (txHash: string) =>
    `https://holesky.etherscan.io/tx/${txHash}`,
}

export const SEPOLIA: Chain = {
  id: SEPOLIA_CHAIN_ID,
  family: "EVM",
  name: "Sepolia",
  isTestnet: true,
  toExplorerUrl: (txHash: string) =>
    `https://sepolia.etherscan.io/tx/${txHash}`,
}

export const DOGE: Chain = {
  id: DOGE_CHAIN_ID,
  family: "DOGE",
  name: "Doge",
  isTestnet: false,
  toExplorerUrl: (txHash: string) =>
    `https://blockexplorer.one/dogecoin/mainnet/tx/${txHash}`,
}

export const DOGE_TESTNET: Chain = {
  id: DOGE_TESTNET_CHAIN_ID,
  family: "DOGE_TESTNET",
  name: "Doge Testnet",
  isTestnet: true,
  toExplorerUrl: (txHash: string) =>
    `https://blockexplorer.one/dogecoin/testnet/tx/${txHash}`,
}

export const BITCOIN: Chain = {
  id: BITCOIN_CHAIN_ID,
  family: "BTC",
  name: "Bitcoin",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://mempool.space/tx/${txHash}`,
}

export const BITCOIN_TESTNET: Chain = {
  id: BITCOIN_TESTNET_CHAIN_ID,
  family: "BTC_TESTNET",
  name: "Bitcoin Testnet",
  isTestnet: true,
  toExplorerUrl: (txHash: string) =>
    `https://mempool.space/testnet/tx/${txHash}`,
}

export const SOLANA: Chain = {
  id: SOLANA_CHAIN_ID,
  family: "SOLANA",
  name: "Solana",
  isTestnet: false,
  toExplorerUrl: (txHash: string) => `https://explorer.solana.com/tx/${txHash}`,
}

export const SOLANA_DEVNET: Chain = {
  id: SOLANA_DEVNET_CHAIN_ID,
  family: "SOLANA_DEVNET",
  name: "Solana Devnet",
  isTestnet: true,
  toExplorerUrl: (txHash: string) =>
    `https://explorer.solana.com/tx/${txHash}?cluster=devnet`,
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
  Array.from(ALL).filter(([, chain]) => !chain.isTestnet),
)

export const AVAILABLE_CHAINS = config.includeTestnetTokens ? ALL : MAINNETS
export const AVAILABLE_EVM_CHAINS = new Map<number, Chain>(
  Array.from(AVAILABLE_CHAINS).filter(([, chain]) => chain.family === "EVM"),
)
export const AVAILABLE_CHAINS_IDS = Array.from(AVAILABLE_CHAINS.keys()).sort()

export const getChainName = (chainId: number): string => {
  const chain = AVAILABLE_CHAINS.get(chainId)
  
  if (!chain) {
    throw new Error(`Chain ID '${chainId}' is not supported`)
  }
  return chain.name
}
