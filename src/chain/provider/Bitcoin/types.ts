import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  ChainProvider,
} from "@/chain/types"

export type BitcoinProvider = {
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY
} & ChainProvider
