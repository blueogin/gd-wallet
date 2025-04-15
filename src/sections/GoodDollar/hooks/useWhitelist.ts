import { useCallback, useMemo } from "react"
import { useSnapshot } from "valtio"

import { generateGoodIDLink } from "gooddollar"

import { type ChainId, Whitelist } from "./types"
import { identityStore } from "@/gooddollar/stores/identityStore"
import { type EVMSigner } from "@/login"

type UseWhitelistOptions = {
  chainId: ChainId
  signer?: EVMSigner
  userName?: string
}

export const useWhitelist = ({
  chainId,
  signer,
  userName,
}: UseWhitelistOptions): Whitelist | undefined => {
  const identitySnap = useSnapshot(identityStore)[chainId]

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

  return useMemo(() => {
    if (identitySnap.isLoading) {
      return undefined
    }
    if (identitySnap.isError) {
      return {
        isError: true,
        error: Error("IdentityStore error"),
      }
    }
    return {
      isError: false,
      chainId,
      isWhitelisted: identitySnap.isWhitelisted,
      whitelist,
    }
  }, [chainId, identitySnap, whitelist])
}
