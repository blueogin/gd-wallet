import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ClaimConfig,
  checkCanClaimOneTimeReward,
  claimOneTimeReward,
  configureContracts,
  getOneTimeRewardAmount,
  hasClaimedOneTimeReward,
  isOneTimeRewardActive,
} from "gooddollar"

import { ChainId, OneTimeReward } from "./types"
import { type EVMSigner } from "@/login"

type OneTimeRewardOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  signer?: EVMSigner
}

export const useOneTimeReward = ({
  claimConfig,
  chainId,
  signer,
}: OneTimeRewardOptions): OneTimeReward | undefined => {
  const [isActive, setIsActive] = useState<boolean>()
  const [rewardAmount, setAmount] = useState<number>()
  const [canClaimReward, setCanClaim] = useState<boolean>()
  const [hasClaimedReward, setHasClaimed] = useState<boolean>()
  const [error, setError] = useState<Error>()

  const updateHasClaimed = useCallback(
    async (address: string) => {
      const claimed = await hasClaimedOneTimeReward(chainId, address)
      setHasClaimed(claimed)
    },
    [chainId],
  )

  const claimReward = useCallback(async () => {
    if (!signer) {
      throw new Error("No signer provided")
    }
    const res = await claimOneTimeReward(chainId, signer)
    await updateHasClaimed(signer.address)

    if (res.txReceipt === null) {
      throw new Error("No transaction receipt found for OneTimeReward claim")
    }

    return res
  }, [chainId, signer, updateHasClaimed])

  useEffect(() => {
    configureContracts(claimConfig.contracts)
    const promises = [
      getOneTimeRewardAmount(chainId).then(setAmount),
      isOneTimeRewardActive(chainId).then(setIsActive),
    ]
    if (signer) {
      promises.push(updateHasClaimed(signer.address))
      promises.push(
        checkCanClaimOneTimeReward(chainId, signer.address).then(setCanClaim),
      )
    }
    Promise.all(promises)
      .then(() => setError(undefined))
      .catch(setError)
  }, [signer, chainId, claimConfig.contracts, updateHasClaimed])

  return useMemo(() => {
    if (error) {
      return {
        isError: true,
        error,
      }
    }

    if (rewardAmount === undefined || isActive === undefined) {
      return undefined
    }

    if (signer) {
      if (canClaimReward === undefined || hasClaimedReward === undefined) {
        return undefined
      }
      return {
        isError: false,
        chainId,
        isActive,
        rewardAmount,
        canClaimReward,
        hasClaimedReward,
        claimReward,
      }
    } else {
      return {
        isError: false,
        chainId,
        isActive,
        rewardAmount,
      }
    }
  }, [
    signer,
    error,
    chainId,
    isActive,
    rewardAmount,
    canClaimReward,
    hasClaimedReward,
    claimReward,
  ])
}
