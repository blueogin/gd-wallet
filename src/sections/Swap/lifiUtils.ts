import { RouteExtended } from "@lifi/sdk"
import { formatUnits } from "ethers"

import { Tx, TxDirection } from "@/hooks/useLedger/types"

export const getPropagatingTxs = (routeExtended: RouteExtended): Tx[] => {
  console.log("routeExtended", routeExtended)

  const propagatingTxs: Tx[] = []
  for (const step of routeExtended.steps) {
    const { action, estimate, execution } = step
    if (!execution) {
      continue
    }
    const { toToken, fromToken, fromAddress, fromAmount, toAddress } = action
    for (const process of execution.process) {
      if (!process.txHash || !process.doneAt) {
        continue
      }

      switch (process.type) {
        case "CROSS_CHAIN": {
          if (!fromAddress) {
            continue
          }
          const amount = formatUnits(fromAmount, fromToken.decimals)
          propagatingTxs.push({
            chainId: fromToken.chainId,
            hash: process.txHash,
            amount,
            timestamp: process.doneAt / 1000,
            from: fromAddress,
            to: estimate.approvalAddress,
            tokenAddress: fromToken.address,
            method: estimate.tool,
            txDirection: TxDirection.OUTGOING,
          })
          break
        }
        case "SWAP": {
          const amount = formatUnits(estimate.toAmount, toToken.decimals)
          if (!toAddress) {
            continue
          }
          propagatingTxs.push({
            chainId: toToken.chainId,
            hash: process.txHash,
            amount,
            timestamp: process.doneAt / 1000,
            from: estimate.approvalAddress,
            to: toAddress,
            tokenAddress: toToken.address,
            method: estimate.tool,
            txDirection: TxDirection.INCOMING,
          })
        }
      }
    }
  }
  return propagatingTxs
}
