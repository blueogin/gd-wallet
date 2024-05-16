import { useCallback, useEffect, useState } from "react"

import {
  ClaimConfig,
  ClaimStats,
  claim as callClaim,
  configureContracts,
  dailyUbi,
  getClaimStats,
  getNextClaim,
  hasClaimed as hasClaimedAtChain,
} from "gooddollar"

import { ClaimAPI, ISigner } from "./types"
import { useEffectOnce } from "@/hooks/utils"

type UseClaimOptions = {
  claimConfig: ClaimConfig
  chainId: number
  address?: string
  signer?: ISigner
}

export const useClaim = ({
  claimConfig,
  chainId,
  address,
  signer,
}: UseClaimOptions): ClaimAPI => {
  const [isLoading, setIsLoading] = useState(true)
  const [hasClaimed, setHasClaimed] = useState(false)
  const [amount, setAmount] = useState<number>(0)
  const [stats, setStats] = useState<ClaimStats | undefined>(undefined)

  // Configure GoodDollar contracts
  useEffectOnce(() => {
    configureContracts(claimConfig.contracts)
  }, [claimConfig])

  const updateHasClaimed = useCallback(
    async (address: string | undefined) => {
      if (!address) {
        return
      }
      const claimed = await hasClaimedAtChain(chainId, address)
      setHasClaimed(claimed)
    },
    [chainId],
  )

  const claim = useCallback(async () => {
    if (!signer) {
      throw new Error("No signer provided")
    }
    if (!address) {
      throw new Error("No address provided")
    }
    const res = await callClaim(chainId, signer)
    await updateHasClaimed(address)

    if (res.txReceipt === null) {
      throw new Error("No transaction receipt found for claim")
    }

    return res.txReceipt.hash
  }, [address, chainId, signer, updateHasClaimed])

  // Fetch amount, stats and check whether user has claimed
  useEffect(() => {
    dailyUbi(chainId).then((amount) => setAmount(amount))
    getClaimStats(chainId).then((stats) => setStats(stats))
    updateHasClaimed(address)
    setIsLoading(false)
  }, [address, chainId, updateHasClaimed])

  return {
    isLoading,
    amount,
    hasClaimed,
    stats,
    claim,
    getNextClaimDate: async () => getNextClaim(chainId),
  }
}
