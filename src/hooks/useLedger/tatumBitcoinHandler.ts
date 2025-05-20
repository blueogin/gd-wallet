import { formatUnits } from "ethers"

import { Tx, TxDirection } from "./types"
import {
  BITCOIN_CHAIN_ID,
  BITCOIN_TESTNET_CHAIN_ID,
  DOGE_CHAIN_ID,
  DOGE_TESTNET_CHAIN_ID,
} from "@/chain/chain-ids"
import {
  getBalance,
  getTransactions,
} from "@/chain/provider/Bitcoin/bitcoinServerUtils"
import { SUPPORTED_FAMILIES } from "@/chain/provider/Bitcoin/types"
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
} from "@/chain/types"
import { ZERO_ADDRESS } from "@/ethers-utils"

const getChainId = (family: SUPPORTED_FAMILIES) => {
  switch (family) {
    case BITCOIN_FAMILY:
      return BITCOIN_CHAIN_ID
    case BITCOIN_TESTNET_FAMILY:
      return BITCOIN_TESTNET_CHAIN_ID
    case DOGE_FAMILY:
      return DOGE_CHAIN_ID
    case DOGE_TESTNET_FAMILY:
      return DOGE_TESTNET_CHAIN_ID
  }
}

export const getAllBitcoinTransactions = async (
  family: SUPPORTED_FAMILIES,
  address: string,
) => {
  //preburn the balance (1 credits)
  const { incoming } = await getBalance(family, address)
  if (incoming <= 0) {
    return []
  }

  //Fetch history (20 credits)
  const txs: Tx[] = []
  const tatumTxs = await getTransactions(family, address)

  for (const tatumTx of tatumTxs) {
    const uniqueInputs = new Set<string>()
    for (const input of tatumTx.inputs) {
      const inputAddress = input.coin.address?.toLowerCase()
      if (!inputAddress || input.coin.value === 0) {
        continue
      }
      uniqueInputs.add(inputAddress)
    }
    const from =
      uniqueInputs.size > 1 ? "multiple" : uniqueInputs.values().next().value
    const txDirection = uniqueInputs.has(address.toLowerCase())
      ? TxDirection.OUTGOING
      : TxDirection.INCOMING

    let outputAmount = 0
    const uniqueOutputs = new Set<string>()
    for (const output of tatumTx.outputs) {
      const outputAddress = output.address?.toLowerCase()
      if (!outputAddress || output.value === 0) {
        continue
      }

      if (txDirection === TxDirection.OUTGOING) {
        if (outputAddress === address.toLowerCase()) {
          //Change output
          continue
        }
      } else {
        if (outputAddress !== address.toLowerCase()) {
          //Change output
          continue
        }
      }
      uniqueOutputs.add(outputAddress)
      outputAmount += output.value
    }

    const to = uniqueOutputs.has(address.toLowerCase())
      ? address
      : uniqueOutputs.size > 1
        ? "multiple"
        : uniqueOutputs.values().next().value

    const amount = formatUnits(outputAmount.toString(), 8)

    //Tx's in mempool are reported with ms precision, whereas confirmed tx's are reported with s precision
    const digits = Math.round(tatumTx.time).toString().length
    const timestamp =
      digits > 10 ? Math.round(tatumTx.time / 1000) : tatumTx.time
    if (to && from) {
      txs.push({
        chainId: getChainId(family),
        hash: tatumTx.hash,
        amount,
        timestamp,
        from,
        to,
        tokenAddress: ZERO_ADDRESS,
        txDirection,
      })
    }
  }
  return txs
}
