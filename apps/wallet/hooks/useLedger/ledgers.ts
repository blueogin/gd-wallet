"use server"

import { ALL } from "ethers-utils"
import logger, { es6Name } from "logger"

import { createScanExplorerApi } from "./scanHandler"

const log = logger.child({ from: es6Name(import.meta.url) })

const createLedgerApi = (chainId: number) => {
  if (!ALL.includes(chainId)) {
    throw new Error("Not supported")
  }
  return createScanExplorerApi(chainId)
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
        log.error(`Error getting transactions ${address}: ${error}`)
        return []
      }),
    ),
  )

  return transactions.flat().sort((a, b) => b.timestamp - a.timestamp)
}
