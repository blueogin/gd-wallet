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
  signer?: EVMSigner
  userName?: string
}

export const useWhitelist = ({
  claimConfig,
  chainId,
  signer,
  userName,
}: UseWhitelistOptions): Whitelist | undefined => {
  const [whitelisted, setWhitelisted] = useState<boolean>()
  const [error, setError] = useState<Error>()

  const getWhitelistUrl = useCallback(
    async (redirectUrl?: string) => {
      if (!signer || !userName) {
        throw new Error("No signer, address or userName provided")
      }
      return generateGoodIDLink(
        signer,
        signer.address,
        userName,
        chainId,
        redirectUrl,
      )
    },
    [signer, userName, chainId],
  )

  const whitelist = useCallback(
    async (redirectUrl?: string) => {
      const goodIDLink = await getWhitelistUrl(redirectUrl)
      window.open(goodIDLink, "_self")
    },
    [getWhitelistUrl],
  )

  useEffect(() => {
    if (!signer) {
      return
    }
    configureContracts(claimConfig.contracts)
    isWhitelisted(chainId, signer.address)
      .then(setWhitelisted)
      .then(() => setError(undefined))
      .catch(setError)
  }, [signer, chainId, claimConfig])

  return useMemo(() => {
    if (error) {
      return {
        isError: true,
        error,
      }
    }
    if (whitelisted === undefined) {
      return undefined
    }
    return {
      isError: false,
      chainId,
      isWhitelisted: whitelisted,
      whitelist,
    }
  }, [chainId, error, whitelisted, whitelist])
}
