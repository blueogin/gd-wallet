import { AVAILABLE_CHAINS } from "../chains"
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  Chain,
  ChainFamily,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
  SOLANA_DEVNET_FAMILY,
  SOLANA_FAMILY,
} from "../types"
import { getBitcoinProvider } from "./Bitcoin/bitcoinProvider"
import { BitcoinProvider } from "./Bitcoin/types"
import { getEVMProvider } from "./EVM/evmProvider"
import { EVMProvider } from "./EVM/types"
import { getSolanaProvider } from "./Solana/solanaProvider"
import { SolanaProvider } from "./Solana/types"

const evmChain: EVMProvider = getEVMProvider()

const bitcoinChain: BitcoinProvider = getBitcoinProvider(BITCOIN_FAMILY)
const bitcoinTestnetChain: BitcoinProvider = getBitcoinProvider(
  BITCOIN_TESTNET_FAMILY,
)
const dogeChain: BitcoinProvider = getBitcoinProvider(DOGE_FAMILY)
const dogeTestnetChain: BitcoinProvider =
  getBitcoinProvider(DOGE_TESTNET_FAMILY)

const solanaChain: SolanaProvider = getSolanaProvider(SOLANA_FAMILY)
const solanaDevnetChain: SolanaProvider =
  getSolanaProvider(SOLANA_DEVNET_FAMILY)

export const getChainProvider = (chainId: number | Chain) => {
  let family: ChainFamily
  if (typeof chainId === "number") {
    const chain = AVAILABLE_CHAINS.get(chainId)
    if (!chain) {
      throw new Error(`Chain ID '${chainId}' is not supported`)
    }
    family = chain.family
  } else {
    family = chainId.family
  }

  switch (family) {
    case "EVM":
      return evmChain
    case "BTC":
      return bitcoinChain
    case "BTC_TESTNET":
      return bitcoinTestnetChain
    case "DOGE":
      return dogeChain
    case "DOGE_TESTNET":
      return dogeTestnetChain
    case "SOLANA":
      return solanaChain
    case "SOLANA_DEVNET":
      return solanaDevnetChain
    default:
      throw new Error(`Chain family '${family}' is not supported!`)
  }
}
