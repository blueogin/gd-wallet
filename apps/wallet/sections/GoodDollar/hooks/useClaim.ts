import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ClaimConfig,
  ClaimStats,
  claim as callClaim,
  configureContracts,
  dailyUbi,
  getClaimStats,
  getNextClaim,
  getTx,
  hasClaimed as hasClaimedAtChain,
} from "gooddollar"
import { getUBIContract } from "gooddollar/contracts"

import { ChainId, Claim } from "./types"
import { type EVMSigner } from "@/login"

type UseClaimOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  signer?: EVMSigner
}

export const useClaim = ({
  claimConfig,
  chainId,
  signer,
}: UseClaimOptions): Claim | undefined => {
  const [hasClaimed, setHasClaimed] = useState(false)
  const [amount, setAmount] = useState<number>(0)
  const [gasLimit, setGasLimit] = useState<bigint>()
  const [stats, setStats] = useState<ClaimStats>()
  const [error, setError] = useState<Error>()
  const [nextClaimDate, setNextClaimDate] = useState<Date>()

  const updateHasClaimed = useCallback(
    async (address: string) => {
      const claimed = await hasClaimedAtChain(chainId, address)
      setHasClaimed(claimed)
    },
    [chainId],
  )

  const claim = useCallback(async () => {
    if (!signer) {
      throw new Error("No signer provided")
    }
    const res = await callClaim(chainId, signer)
    await updateHasClaimed(signer.address)

    if (res.txReceipt === null) {
      throw new Error("No transaction receipt found for claim")
    }

    return res
  }, [chainId, signer, updateHasClaimed])

  const updateNextClaim = useCallback(() => {
    getNextClaim(chainId).then(setNextClaimDate).catch(setError)
  }, [])

  // Fetch next claim date and sets a timeout 1second after next cycle starts
  useEffect(() => {
    if (!nextClaimDate) {
      configureContracts(claimConfig.contracts)
      updateNextClaim()
    } else {
      const now = Date.now()
      if (nextClaimDate.getTime() > now) {
        const timer = setTimeout(
          updateNextClaim,
          nextClaimDate.getTime() + 1000 - now,
        )
        return () => clearTimeout(timer)
      }
    }
  }, [nextClaimDate, updateNextClaim])

  // Fetch amount, stats and check whether user has claimed
  // Uses nextClaimDate as dependency to retrigger after a new cycle has started
  useEffect(() => {
    if (!signer || !nextClaimDate) {
      return
    }
    Promise.all([
      dailyUbi(chainId).then(setAmount),
      getClaimStats(chainId).then(setStats),
      getTx(chainId, signer.address, getUBIContract, "claim").then(
        ({ gasLimit }) => setGasLimit(gasLimit),
      ),
      updateHasClaimed(signer.address),
    ])
      .then(() => setError(undefined))
      .catch(setError)
  }, [signer, chainId, claimConfig, nextClaimDate, updateHasClaimed])

  return useMemo(() => {
    if (error) {
      return {
        isError: true,
        error,
      }
    }
    if (stats && gasLimit && nextClaimDate) {
      return {
        isError: false,
        chainId,
        amount,
        hasClaimed,
        stats,
        gasLimit,
        nextClaimDate,
        claim,
      }
    }
    return undefined
  }, [
    error,
    chainId,
    amount,
    hasClaimed,
    stats,
    gasLimit,
    nextClaimDate,
    claim,
  ])
}
