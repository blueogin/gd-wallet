import { useIntervalEffect } from "@react-hookz/web"
import { useCallback, useMemo } from "react"
import { useSnapshot } from "valtio"

import { type ChainId, type Claim } from "./types"
import { estimateTypeAndFees, sendTx } from "@/ethers-utils"
import { type ClaimStats } from "@/gooddollar"
import { claimUBIStore, refreshUbiStore } from "@/gooddollar/stores/ubiStore"
import { formatG$ } from "@/gooddollar/utils"
import { type EVMSigner } from "@/login"

type UseClaimOptions = {
  chainId: ChainId
  signer?: EVMSigner
}

export const useClaim = ({
  chainId,
  signer,
}: UseClaimOptions): Claim | undefined => {
  const claimSnap = useSnapshot(claimUBIStore)[chainId]

  const claim = useCallback(async () => {
    if (!signer) {
      throw new Error("No signer provided")
    }

    if (claimSnap.isLoading || claimSnap.isError) {
      throw new Error("Claim is loading or in error state")
    }

    if (claimSnap.canClaim === false) {
      throw new Error("Claim is not available")
    }

    const broadcastRequest = await claimSnap.getClaimTx()
    const broadcastOptions = await estimateTypeAndFees(chainId)

    const res = await sendTx(
      signer,
      claimSnap.gasLimit,
      broadcastRequest,
      broadcastOptions,
    )
    refreshUbiStore(chainId)

    if (res.txReceipt === null) {
      throw new Error("No transaction receipt found for claim")
    }
    return res
  }, [chainId, signer, claimSnap])

  // Every second check if next claim date has passed
  useIntervalEffect(() => {
    const now = Date.now()
    if (claimSnap.isLoading || claimSnap.isError) {
      return
    }
    if (claimSnap.hasClaimed && now > claimSnap.nextClaim) {
      refreshUbiStore(chainId)
    }
  }, 1000)

  return useMemo(() => {
    if (claimSnap.isLoading) {
      return undefined
    }

    if (claimSnap.isError) {
      return {
        isError: true,
        error: Error("Claim is in error state"),
      }
    }

    const stats: ClaimStats = {
      claimers: Number(claimSnap.dailyStats.claimers),
      claimAmount: Number(formatG$(claimSnap.dailyStats.claimAmount, chainId)),
      distribution: Number(formatG$(claimSnap.dailyCyclePool, chainId)),
    }

    return {
      isError: false,
      chainId,
      amount: Number(formatG$(claimSnap.dailyUbi, chainId)),
      hasClaimed: claimSnap.hasClaimed,
      stats,
      gasLimit: claimSnap.canClaim ? claimSnap.gasLimit : BigInt(0),
      nextClaimDate: new Date(claimSnap.nextClaim),
      claim,
    }
  }, [chainId, claimSnap, claim])
}
