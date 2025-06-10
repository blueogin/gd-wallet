import type {
  ChainProvider,
  SOLANA_DEVNET_FAMILY,
  SOLANA_FAMILY,
} from "@/chain/types"

export type SUPPORTED_FAMILIES =
  | typeof SOLANA_FAMILY
  | typeof SOLANA_DEVNET_FAMILY

export type SolanaProvider = ChainProvider & {
  family: SUPPORTED_FAMILIES
}
