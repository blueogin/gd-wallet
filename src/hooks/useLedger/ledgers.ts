"use server"

import { createScanAlchemyExplorerApi } from "./scanAlchemyHandler"
import { createScanExplorerApi } from "./scanHandler"
import { LedgerApi } from "./types"
import {
  BASE_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  POLYGON_CHAIN_ID,
} from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"

const createLedgerApi = (chainId: number) => {
  const chain = AVAILABLE_CHAINS.get(chainId)
  if (!chain) {
    throw new Error(`Chain ID ${chainId} is not supported`)
  }

  if (chain.family === "DOGE") {
    const api: LedgerApi = {
      getAllTransactions: async () => [],
    }
    return api
  }

  if (chain.family === "EVM") {
    switch (chainId) {
      case ETHEREUM_CHAIN_ID:
      case POLYGON_CHAIN_ID:
      case BASE_CHAIN_ID:
      case OPTIMISM_CHAIN_ID:
        // TODO: BNB is not working properly atm
        return createScanAlchemyExplorerApi(chainId)
      default:
        return createScanExplorerApi(chainId)
    }
  }
  throw new Error(`Chain family ${chain.family} is not supported`)
}

export const getMultiChainLedger = async ([address, chainIds]: [
  string,
  number[],
]) => {
  if (!address) {
    return []
  }

  const apis = chainIds.map(createLedgerApi)

  const transactions = await Promise.all(
    apis.map((api) =>
      api.getAllTransactions(address).catch((error) => {
        console.error(`Error getting transactions ${address}: ${error}`)
        return []
      }),
    ),
  )

  return transactions.flat().sort((a, b) => b.timestamp - a.timestamp)
}
