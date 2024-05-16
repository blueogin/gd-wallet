import { useCallback, useEffect, useState } from "react"

import {
  ClaimConfig,
  configureContracts,
  generateGoodIDLink,
  isWhitelisted,
} from "gooddollar"

import { ISigner, WhitelistAPI } from "./types"
import { useEffectOnce } from "@/hooks/utils"

type UseWhitelistOptions = {
  claimConfig: ClaimConfig
  chainId: number
  address?: string
  signer?: ISigner
  userName?: string
}

export const useWhitelist = ({
  claimConfig,
  chainId,
  address,
  signer,
  userName,
}: UseWhitelistOptions): WhitelistAPI => {
  const [isLoading, setIsLoading] = useState(true)
  const [whitelisted, setWhitelisted] = useState(false)

  // Configure GoodDollar contracts
  useEffectOnce(() => {
    configureContracts(claimConfig.contracts)
  }, [claimConfig])

  const getWhitelistUrl = useCallback(
    async (redirectUrl?: string) => {
      if (!signer || !address || !userName) {
        throw new Error("No signer, address or userName provided")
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

  useEffect(() => {
    if (!address) {
      return
    }
    isWhitelisted(chainId, address).then((whitelisted) => {
      setWhitelisted(whitelisted)
      setIsLoading(false)
    })
  }, [address, chainId])

  return {
    isLoading,
    isWhitelisted: whitelisted,
    whitelist,
  }
}
