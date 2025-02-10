"use server"

import { ALL, BASE, ETHEREUM, OPTIMISM, POLYGON } from "ethers-utils"

import { createScanAlchemyExplorerApi } from "./scanAlchemyHandler"
import { createScanExplorerApi } from "./scanHandler"

const createLedgerApi = (chainId: number) => {
  if (!ALL.includes(chainId)) {
    throw new Error(`Chain ID ${chainId} is not supported`)
  }
  switch (chainId) {
    case ETHEREUM:
    case POLYGON:
    case BASE:
    case OPTIMISM:
      // TODO: BNB is not working properly atm
      return createScanAlchemyExplorerApi(chainId)
    default:
      return createScanExplorerApi(chainId)
  }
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
