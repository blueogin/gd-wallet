import { uniqBy } from "lodash"
import { useMemo } from "react"
import useSWRImmutable from "swr/immutable"
import { proxy, useSnapshot } from "valtio"

import { getMultiChainLedger } from "./ledgers"
import { Tx } from "./types"

const propagatingListStore = proxy<{ [key: string]: Tx }>({})
export const addPropagatingTx = (tx: Tx) => {
  propagatingListStore[tx.hash + tx.chainId] = tx
}

export function useLedger(address: string | undefined, chainIds: number[]) {
  const propagatingListSnap = useSnapshot(propagatingListStore)

  const { data: multiChainLedger, isLoading } = useSWRImmutable(
    [address, "multiChainLedger"],
    async ([address]) => {
      return address ? getMultiChainLedger([address, chainIds]) : undefined
    },
    {
      // 10 minutes
      refreshInterval: 10 * 60 * 1000,
      keepPreviousData: true,
      onSuccess: (newData) => {
        if (!newData) return

        for (const tx of newData) {
          if (Object.values(propagatingListSnap).length === 0) break
          // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
          delete propagatingListStore[tx.hash + tx.chainId]
        }
      },
    },
  )

  const txs = useMemo(() => {
    const transactions = [
      ...Object.values(propagatingListSnap),
      ...(multiChainLedger || []),
    ].sort((a, b) => b.timestamp - a.timestamp)
    //ActivityHistory could be fetched before adding to the propagatingList
    return uniqBy(transactions, (v) => v.hash + v.chainId)
  }, [multiChainLedger, propagatingListSnap])

  const recentTransfers = useMemo(() => {
    const transfers = txs.filter(
      (e) =>
        ["Transferred", "Sent"].includes(e.method) &&
        e.from.toLowerCase() === address?.toLowerCase(),
    )
    const uniqueTransfers = uniqBy(transfers, "to")
    return uniqueTransfers.slice(0, 5)
  }, [address, txs])

  return {
    multiChainLedger: txs,
    isLoading,
    recentTransfers,
  }
}
