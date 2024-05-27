import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ClaimConfig,
  configureContracts,
  generateGoodIDLink,
  isWhitelisted,
} from "gooddollar"

import { ChainId, Whitelist } from "./types"
import { type EVMSigner } from "@/login"

type UseWhitelistOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  address?: string
  signer?: EVMSigner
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
  const [error, setError] = useState<Error>()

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
    isWhitelisted(chainId, address)
      .then(setWhitelisted)
      .then(() => setError(undefined))
      .catch(setError)
  }, [address, chainId, claimConfig])

  return useMemo(() => {
    if (error) {
      return {
        isError: true,
        error,
      }
    }
    if (whitelisted) {
      return {
        isError: false,
        chainId,
        isWhitelisted: whitelisted,
        whitelist,
      }
    }
    return undefined
  }, [chainId, error, whitelisted, whitelist])
}
