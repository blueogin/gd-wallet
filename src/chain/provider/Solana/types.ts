import {
  Address,
  FullySignedTransaction,
  Lamports,
  MicroLamports,
  Signature,
  Transaction,
} from "gill"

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

  createSendSolTransaction: (
    source: Address,
    destination: Address,
    amount: Lamports,
  ) => Promise<Transaction>

  createSendSplTransaction: (
    source: Address,
    destination: Address,
    mint: Address,
    tokenProgram: Address,
    amount: bigint,
  ) => Promise<Transaction>

  getTokenProgramForMint: (source: Address, mint: Address) => Promise<Address>

  getAtaCreationCost: (
    destination: Address,
    mint: Address,
    tokenProgram: Address,
  ) => Promise<Lamports>

  getBaseFee: (tx: Transaction) => Promise<Lamports>

  getPrioritizationFee: () => Promise<MicroLamports>

  getComputeUnits: (tx: Transaction) => Promise<bigint>

  broadcastTransaction: (tx: FullySignedTransaction) => Promise<Signature>
}
