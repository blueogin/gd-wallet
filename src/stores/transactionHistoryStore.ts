import { proxy } from "valtio"
import { proxyMap } from "valtio/utils"

import { AVAILABLE_CHAINS_IDS } from "@/chain/chains"
import { getChainProvider } from "@/chain/provider/provider"
import { Tx } from "@/hooks/useLedger/types"
import { Addresses } from "@/login"

const AMOUNTS_REFRESH_INTERVAL_MS = 1000 * 60 * 10 // 10 minutes
const propagatingListStore = proxy<{ [key: string]: Tx }>({})

type ActivityHistoryStore = {
  perChain: Map<number, Tx[]>
  isLoading: boolean
  lastRefreshAllTimestamp: number
  refreshHistory: (addresses: Addresses | undefined) => Promise<void>
  addPropagatingTx: (tx: Tx) => void
}

const addPropagatingTx = (tx: Tx) => {
  if (propagatingListStore[tx.hash + tx.chainId]) {
    return
  }

  propagatingListStore[tx.hash + tx.chainId] = tx
  const chainHistory = activityHistoryStore.perChain.get(tx.chainId) ?? []
  if (chainHistory.find((t) => t.hash === tx.hash)) {
    return
  }

  const newChainHistory = chainHistory
    .concat(tx)
    .sort((a, b) => b.timestamp - a.timestamp)
  activityHistoryStore.perChain.set(tx.chainId, newChainHistory)
}

const refreshHistory = async (addresses: Addresses | undefined) => {
  const now = Date.now()
  if (
    !addresses ||
    now - activityHistoryStore.lastRefreshAllTimestamp <
      AMOUNTS_REFRESH_INTERVAL_MS
  ) {
    return
  }

  activityHistoryStore.lastRefreshAllTimestamp = now
  activityHistoryStore.isLoading = true

  try {
    await refreshAllChains(addresses)
  } catch (error) {
    console.error(error)
  } finally {
    activityHistoryStore.isLoading = false
  }
}

const refreshAllChains = async (addresses: Addresses) => {
  const promises = AVAILABLE_CHAINS_IDS.map((chainId) =>
    refreshHistorySingleChain(addresses, chainId),
  )
  await Promise.allSettled(promises)
}

const refreshHistorySingleChain = async (
  addresses: Addresses,
  chainId: number,
) => {
  const provider = getChainProvider(chainId)
  const address = addresses.get(provider.family)
  if (!address) {
    throw new Error(`Address not found for provider: ${provider.family}`)
  }
  const history = await provider.getTransactions(chainId, address)
  addTransactionsFromPropagatingStore(history)
  activityHistoryStore.perChain.set(chainId, history)
}
const addTransactionsFromPropagatingStore = (history: Tx[]) => {
  const existingHashes = new Set(history.map((t) => t.hash))
  const idsToDelete: string[] = []

  for (const id in propagatingListStore) {
    const transaction = propagatingListStore[id]
    if (existingHashes.has(transaction.hash)) {
      idsToDelete.push(id)
    } else {
      history.push(transaction)
    }
  }
  idsToDelete.map((id) => Reflect.deleteProperty(propagatingListStore, id))
}

export const activityHistoryStore = proxy<ActivityHistoryStore>({
  perChain: proxyMap(),
  isLoading: false,
  lastRefreshAllTimestamp: 0,
  refreshHistory: refreshHistory,
  addPropagatingTx: addPropagatingTx,
})
