import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ClaimConfig,
  checkCanClaimOneTimeReward,
  claimOneTimeReward,
  configureContracts,
  getOneTimeRewardAmount,
  getWelcomeRewardTx,
  hasClaimedOneTimeReward,
  isOneTimeRewardActive,
} from "gooddollar"
import { getOneTimeRewardContract } from "gooddollar/contracts"

import { ChainId, OneTimeReward } from "./types"
import { type EVMSigner } from "@/login"

type OneTimeRewardOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  signer?: EVMSigner
  skip?: boolean
}

export const useOneTimeReward = ({
  claimConfig,
  chainId,
  signer,
  skip = false,
}: OneTimeRewardOptions): OneTimeReward | undefined => {
  const [isActive, setIsActive] = useState<boolean>()
  const [rewardAmount, setAmount] = useState<number>()
  const [gasLimit, setGasLimit] = useState<bigint>()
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
    if (skip) {
      return
    }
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
      promises.push(
        getWelcomeRewardTx(
          chainId,
          signer.address,
          getOneTimeRewardContract,
        ).then(({ gasLimit }) => setGasLimit(gasLimit)),
      )
    }
    Promise.all(promises)
      .then(() => setError(undefined))
      .catch(setError)
  }, [skip, signer, chainId, claimConfig.contracts, updateHasClaimed])

  return useMemo(() => {
    if (skip) {
      return {
        isError: true,
        error: new Error("OneTimeReward hook is skipped"),
      }
    }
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
      if (
        canClaimReward === undefined ||
        hasClaimedReward === undefined ||
        gasLimit === undefined
      ) {
        return undefined
      }
      return {
        isError: false,
        chainId,
        isActive,
        rewardAmount,
        canClaimReward,
        hasClaimedReward,
        gasLimit,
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
    skip,
    signer,
    error,
    chainId,
    isActive,
    rewardAmount,
    canClaimReward,
    hasClaimedReward,
    gasLimit,
    claimReward,
  ])
}
