import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ClaimConfig,
  configureContracts,
  generateGoodIDLink,
  isWhitelisted,
} from "gooddollar"

import { ChainId, Whitelist } from "./types"
import { type ISigner } from "@/login"

type UseWhitelistOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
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
}: UseWhitelistOptions): Whitelist | undefined => {
  const [whitelisted, setWhitelisted] = useState<boolean>()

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
    configureContracts(claimConfig.contracts)
    isWhitelisted(chainId, address).then((whitelisted) => {
      setWhitelisted(whitelisted)
    })
  }, [address, chainId, claimConfig])

  return useMemo(() => {
    return whitelisted
      ? {
          chainId,
          isWhitelisted: whitelisted,
          whitelist,
        }
      : undefined
  }, [chainId, whitelisted, whitelist])
}
