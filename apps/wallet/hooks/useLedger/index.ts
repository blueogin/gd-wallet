import { uniqBy } from "lodash"
import useSWRImmutable from "swr/immutable"

import { getMultiChainLedger } from "./ledgers"

export function useLedger(address: string | undefined, chainIds: number[]) {
  const { data: multiChainLedger, isLoading } = useSWRImmutable(
    [address, "multiChainLedger"],
    async ([address]) => {
      return address ? getMultiChainLedger([address, chainIds]) : undefined
    },
    {
      refreshInterval: 15000,
    },
  )

  const { data: recentTransfers } = useSWRImmutable(
    [address, multiChainLedger, "recentTransfers"],
    ([address, multiChainLedger]) => {
      const transfers =
        multiChainLedger &&
        multiChainLedger.filter(
          (e) =>
            ["Transferred", "Sent"].includes(e.method) &&
            e.from.toLowerCase() === address?.toLowerCase(),
        )
      const uniqueTransfers = uniqBy(transfers, "to")
      return uniqueTransfers.slice(0, 5)
    },
  )

  return { multiChainLedger, isLoading, recentTransfers }
}
