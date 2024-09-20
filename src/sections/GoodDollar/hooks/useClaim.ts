import { useIntervalEffect } from "@react-hookz/web"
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
  const [nextClaimDateMs, setNextClaimDateMs] = useState<number>()
  const [isBeginningOfNewCycle, setIsBeginningOfNewCycle] = useState(false)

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

  // configure contracts and update next claim date
  useEffect(() => {
    configureContracts(claimConfig.contracts)
    getNextClaim(chainId)
      .then((date) => setNextClaimDateMs(date.getTime()))
      .catch(setError)
  }, [chainId, claimConfig.contracts])

  // Fetch amount, stats and check whether user has claimed
  // Uses nextClaimDate as dependency to retrigger after a new cycle has started
  useEffect(() => {
    if (!signer || !nextClaimDateMs) {
      return
    }

    Promise.all([
      dailyUbi(chainId).then(setAmount),
      getClaimStats(chainId).then(setStats),
      getTx(chainId, signer.address, getUBIContract, "claim").then(
        ({ gasLimit }) => setGasLimit(gasLimit),
      ),
      // If we're in a new cycle, before the contract reflects it, we reset hasClaimed
      isBeginningOfNewCycle
        ? setHasClaimed(false)
        : updateHasClaimed(signer.address),
    ])
      .then(() => setError(undefined))
      .catch(setError)
  }, [
    signer,
    chainId,
    claimConfig,
    nextClaimDateMs,
    isBeginningOfNewCycle,
    updateHasClaimed,
  ])

  // Every second check if next claim date has passed
  useIntervalEffect(() => {
    const now = Date.now()

    if (nextClaimDateMs && now > nextClaimDateMs) {
      getNextClaim(chainId)
        .then((date) => {
          const newNextClaimDateMs = date.getTime()
          setNextClaimDateMs(newNextClaimDateMs)
          // If newNextClaimDate did not update in the new cycle, then set isBeginningOfNewCycle to true
          setIsBeginningOfNewCycle(newNextClaimDateMs <= nextClaimDateMs)
        })
        .catch(setError)
    }
  }, 1000)

  return useMemo(() => {
    if (error) {
      return {
        isError: true,
        error,
      }
    }
    if (stats && gasLimit && nextClaimDateMs) {
      return {
        isError: false,
        chainId,
        amount,
        hasClaimed,
        stats,
        gasLimit,
        nextClaimDate: new Date(nextClaimDateMs),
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
    nextClaimDateMs,
    claim,
  ])
}
