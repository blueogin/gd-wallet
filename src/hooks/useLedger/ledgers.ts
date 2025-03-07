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
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
  EVM_FAMILY,
} from "@/chain/types"
import type { Addresses } from "@/login/types"

const createLedgerApi = (chainId: number) => {
  const chain = AVAILABLE_CHAINS.get(chainId)
  if (!chain) {
    throw new Error(`Chain ID ${chainId} is not supported`)
  }

  switch (chain.family) {
    case BITCOIN_FAMILY:
    case DOGE_FAMILY:
    case BITCOIN_TESTNET_FAMILY:
    case DOGE_TESTNET_FAMILY:
      const api: LedgerApi = {
        family: chain.family,
        getAllTransactions: async () => [],
      }
      return api
    case EVM_FAMILY:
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
}

export const getMultiChainLedger = async ([addresses, chainIds]: [
  Addresses,
  number[],
]) => {
  const apis = chainIds.map(createLedgerApi)

  const transactions = await Promise.all(
    apis.map(async (api) => {
      const address = addresses.get(api.family)
      if (!address) {
        return []
      }
      return await api.getAllTransactions(address).catch((error) => {
        console.error(`Error getting transactions ${address}: ${error}`)
        return []
      })
    }),
  )

  return transactions.flat().sort((a, b) => b.timestamp - a.timestamp)
}
