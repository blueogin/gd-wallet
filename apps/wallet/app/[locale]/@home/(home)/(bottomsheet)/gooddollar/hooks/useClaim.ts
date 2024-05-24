import { useCallback, useEffect, useMemo, useState } from "react"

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

import { ChainId, Claim } from "./types"
import { type ISigner } from "@/login"

type UseClaimOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  address?: string
  signer?: ISigner
}

export const useClaim = ({
  claimConfig,
  chainId,
  address,
  signer,
}: UseClaimOptions): Claim | undefined => {
  const [hasClaimed, setHasClaimed] = useState(false)
  const [amount, setAmount] = useState<number>(0)
  const [stats, setStats] = useState<ClaimStats>()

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

  const getNextClaimDate = useCallback(
    async () => getNextClaim(chainId),
    [chainId],
  )

  // Fetch amount, stats and check whether user has claimed
  useEffect(() => {
    configureContracts(claimConfig.contracts)
    dailyUbi(chainId).then(setAmount)
    getClaimStats(chainId).then(setStats)
    updateHasClaimed(address)
  }, [address, chainId, claimConfig, updateHasClaimed])

  return useMemo(() => {
    return stats
      ? {
          chainId,
          amount,
          hasClaimed,
          stats,
          claim,
          getNextClaimDate,
        }
      : undefined
  }, [chainId, amount, hasClaimed, stats, claim, getNextClaimDate])
}
