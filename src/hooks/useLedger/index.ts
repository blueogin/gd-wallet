import { useMemo } from "react"
import useSWRImmutable from "swr/immutable"
import { proxy, useSnapshot } from "valtio"

import { getMultiChainLedger } from "./ledgers"
import type { Tx } from "./types"
import type { Addresses } from "@/login/types"

const propagatingListStore = proxy<{ [key: string]: Tx }>({})

export const addPropagatingTx = (tx: Tx) => {
  propagatingListStore[tx.hash + tx.chainId] = tx
}

export function useLedger(
  addresses: Addresses | undefined,
  chainIds: number[],
) {
  const propagatingListSnap = useSnapshot(propagatingListStore)

  const { data: multiChainLedger, isLoading } = useSWRImmutable(
    addresses && [addresses, "multiChainLedger"],
    async ([addresses]) => getMultiChainLedger([addresses, chainIds]),
    {
      // 10 minutes
      refreshInterval: 600000,
      keepPreviousData: true,
      onSuccess: (newData) => {
        if (!newData) return

        for (const tx of newData) {
          if (Object.values(propagatingListSnap).length === 0) break
          Reflect.deleteProperty(propagatingListStore, tx.hash + tx.chainId)
        }
      },
    },
  )

  const txs = useMemo(() => {
    return [
      ...Object.values(propagatingListSnap),
      ...(multiChainLedger || []),
    ].sort((a, b) => b.timestamp - a.timestamp)
  }, [multiChainLedger, propagatingListSnap])

  return {
    multiChainLedger: txs,
    isLoading,
  }
}
