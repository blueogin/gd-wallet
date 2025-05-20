import type * as bitcoin from "bitcoinjs-lib"

import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  ChainProvider,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
} from "@/chain/types"

export type SUPPORTED_FAMILIES =
  | typeof BITCOIN_FAMILY
  | typeof BITCOIN_TESTNET_FAMILY
  | typeof DOGE_FAMILY
  | typeof DOGE_TESTNET_FAMILY

export type BitcoinProvider = ChainProvider & {
  family: SUPPORTED_FAMILIES
  DUST_AMOUNT: number

  getNetworkFeeSatsPerByte: () => Promise<number>

  calculateNetworkFeeBytesRequired: (inputs: number, outputs: number) => number

  createSendToPSBT: (
    fromAddress: string,
    toAddress: string,
    amountSats: bigint,
    feePerByteSats: number,
  ) => Promise<bitcoin.Psbt>

  broadcastTransaction: (tx: bitcoin.Transaction) => Promise<string>
}
