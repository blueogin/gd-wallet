import { Signer } from "ethers/providers"
import { noop } from "lodash"
import { useCallback, useEffect, useRef, useState } from "react"

import { FUSE } from "ethers-utils"
import {
  ClaimConfig,
  ClaimStats,
  claim,
  configureContracts,
  dailyUbi,
  generateGoodIDLink,
  getClaimStats,
  getNextClaim,
  hasClaimed as hasClaimedAtChain,
  isWhitelisted,
  parseGoodIDRedirectUrl,
  topWallet,
} from "gooddollar"
import logger, { es6Name } from "logger"

import { useEffectOnce } from "@/hooks/utils"

type ISigner = Pick<Signer, "getAddress" | "signTransaction" | "signMessage">

const log = logger.child({ from: es6Name(import.meta.url) })

type UseG$ClaimOptions = {
  claimConfig: ClaimConfig
  chainId: number
  address?: string
  signer?: ISigner
  userName?: string
  onClaimInitiated?: (chainId: number, amount: number) => unknown
  onClaimSucceeded?: (chainId: number, amount: number) => unknown
  onClaimFailed?: (chainId: number, e: Error) => unknown
}

type UseG$ClaimHook = {
  claimAmount: number
  nextClaim: Date | undefined
  g$Claim: () => Promise<void>
  whitelist: (redirectUrl?: string) => Promise<void>
  // TODO: depending of the final UI will replace whitelist() or will be removed
  getWhitelistUrl: (redirectUrl?: string) => Promise<string>
  wasJustWhitelisted: () => boolean | undefined
  hasClaimed: boolean
  whitelisted: boolean
  claimStats: ClaimStats | undefined
}

export const useG$Claim = ({
  claimConfig,
  chainId,
  address,
  signer,
  userName,
  onClaimInitiated = noop,
  onClaimSucceeded = noop,
  onClaimFailed = noop,
}: UseG$ClaimOptions): UseG$ClaimHook => {
  const [nextClaim, setNextClaim] = useState<Date>()
  const [whitelisted, setWhitelisted] = useState(false)
  const [hasClaimed, setHasClaimed] = useState(false)
  const [claimStats, setClaimStats] = useState<ClaimStats>()
  const [claimAmount, setClaimAmount] = useState(0)

  const whitelistSyncStateRef = useRef<Promise<boolean>>()
  const goodIdRedirectProcessingRef = useRef<boolean>(false)

  const wasJustWhitelisted = useCallback(() => {
    if (goodIdRedirectProcessingRef.current) {
      return false
    }

    try {
      goodIdRedirectProcessingRef.current = true

      return parseGoodIDRedirectUrl(chainId)
    } catch (e: unknown) {
      if (e instanceof Error) {
        log.warn("useG$Claim goodID verification failed:", e.message, e)
      }
    }
  }, [chainId])

  const updateHasClaimed = useCallback(async () => {
    try {
      if (address === undefined) {
        throw new Error("No address provided")
      }

      const claimed = await hasClaimedAtChain(chainId, address)

      setHasClaimed(claimed)
    } catch (e: unknown) {
      if (e instanceof Error) {
        log.warn("useG$Claim failed to get has claimed status: ", e.message, e)
      }
    }
  }, [setHasClaimed, chainId, address])

  const updateClaim = useCallback(
    async (nextClaimDate: Date) => {
      try {
        setNextClaim(nextClaimDate)

        await Promise.all([
          updateHasClaimed(),
          dailyUbi(chainId).then(setClaimAmount),
          getClaimStats(chainId).then(setClaimStats),
        ])
      } catch (e: unknown) {
        if (e instanceof Error) {
          log.warn(
            "useG$Claim failed to get UBI amount and/or stats: ",
            e.message,
            e,
          )
        }
      }
    },
    [updateHasClaimed, setClaimStats, setClaimAmount, chainId],
  )

  const getWhitelistUrl = useCallback(
    async (redirectUrl?: string) => {
      if (!signer || !address || !userName) {
        throw new Error("No signer or userName provided")
      }

      return generateGoodIDLink(signer, address, userName, chainId, redirectUrl)
    },
    [signer, address, userName, chainId],
  )

  const whitelist = useCallback(
    async (redirectUrl?: string) => {
      const goodIDLink = await getWhitelistUrl(redirectUrl)
      window.open(goodIDLink, "_self")
    },
    [getWhitelistUrl],
  )

  const g$Claim = useCallback(async () => {
    onClaimInitiated(chainId, claimAmount)
    try {
      if (!signer) {
        throw new Error("No signer provided")
      }

      const whitelisted = await whitelistSyncStateRef.current

      if (!whitelisted) {
        throw new Error(
          `Attempt to claim from non-ehitelisted account at chain '${chainId}'`,
        )
      }

      await claim(chainId, signer)
      await updateHasClaimed()
      onClaimSucceeded(chainId, claimAmount)
    } catch (e: unknown) {
      if (e instanceof Error) {
        log.warn("useG$Claim claim failed:", e.message, e)
        onClaimFailed(chainId, e)
      }
    }
  }, [
    chainId,
    claimAmount,
    signer,
    updateHasClaimed,
    onClaimInitiated,
    onClaimSucceeded,
    onClaimFailed,
  ])

  useEffectOnce(() => {
    configureContracts(claimConfig.contracts)
  }, [claimConfig])

  useEffect(() => {
    if (!address) {
      return
    }

    let timeout: ReturnType<typeof setTimeout>
    const getNextClaimDate = async () => getNextClaim(chainId)

    getNextClaimDate().then((currentDate) => {
      const fetchNextAndUpdate = async () => {
        const nextDate = await getNextClaimDate()

        if (nextDate.getTime() !== currentDate.getTime()) {
          updateClaim(nextDate)
          return
        }

        timeout = setTimeout(fetchNextAndUpdate, 1000)
      }

      updateClaim(currentDate)

      const msUntilNextClaim = currentDate.getTime() - Date.now()
      if (msUntilNextClaim > 0) {
        timeout = setTimeout(fetchNextAndUpdate, msUntilNextClaim + 1000)
      }
    })

    return () => {
      if (timeout) {
        clearTimeout(timeout)
      }
    }
  }, [updateClaim, chainId, address])

  useEffect(() => {
    if (!address) {
      return
    }

    const whitelistSync = () =>
      isWhitelisted(address, (chainId: number, whitelisted: boolean) => {
        if (chainId === FUSE && whitelisted) {
          setWhitelisted(true)
        }
      })

    const fulfillFaucet = async (whitelisted: boolean) => {
      if (whitelisted) {
        try {
          await topWallet(chainId, address)
        } catch (e: unknown) {
          if (e instanceof Error) {
            log.warn("useG$Claim GoodFaucet failed:", e.message, e)
          }

          throw e // to be caught in g$claim, will call onError(e)
        }
      }

      return whitelisted
    }

    whitelistSyncStateRef.current = whitelistSync().then(fulfillFaucet)
  }, [signer, address, chainId, setClaimAmount, updateClaim, g$Claim])

  return {
    nextClaim,
    claimAmount,
    g$Claim,
    whitelist,
    getWhitelistUrl,
    hasClaimed,
    whitelisted,
    claimStats,
    wasJustWhitelisted,
  }
}
