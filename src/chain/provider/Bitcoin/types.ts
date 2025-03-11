import type * as bitcoin from "bitcoinjs-lib"

import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  ChainProvider,
} from "@/chain/types"

export type BitcoinProvider = ChainProvider & {
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY
  DUST_AMOUNT: number

  getNetworkFeeSatsPerByte: () => Promise<number>

  calculateNetworkFeeBytesRequired: (
    inputs: number,
    outputs: number,
    type: "segwit",
  ) => number

  createSendToPSBT: (
    fromAddress: string,
    toAddress: string,
    amountSats: bigint,
    feePerByteSats: number,
  ) => Promise<bitcoin.Psbt>

  broadcastTransaction: (tx: bitcoin.Transaction) => Promise<string>
}
