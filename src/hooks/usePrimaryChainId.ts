"use client"

import { useEffect, useState } from "react"
import { useSnapshot } from "valtio"

import { config } from "@/config"
import { identityStore } from "@/gooddollar/stores/identityStore"
import type { INVITEABLE_CHAIN_ID } from "@/gooddollar/stores/inviteCodeStore"
import { GOODDOLLAR_NETS } from "@/gooddollar/types"

export function usePrimaryChainId(): INVITEABLE_CHAIN_ID {
  const [primaryChainId, setPrimaryChainId] = useState<INVITEABLE_CHAIN_ID>(
    config.primaryChainId as INVITEABLE_CHAIN_ID,
  )
  const identities = useSnapshot(identityStore)

  useEffect(() => {
    const chainId = GOODDOLLAR_NETS.find((c) => {
      const w = identities[c]
      return !w.isLoading && !w.isError && w.isWhitelisted
    })
    setPrimaryChainId(
      (chainId && "whitelistedOnChainOrDefault" in identities[chainId]
        ? identities[chainId].whitelistedOnChainOrDefault
        : config.primaryChainId) as INVITEABLE_CHAIN_ID,
    )
  }, [identities])

  return primaryChainId
}

