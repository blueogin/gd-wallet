import { useMemo } from "react"

import { ClaimConfig } from "gooddollar"

import { ChainId, Claim, Faucet, Whitelist } from "./types"
import { useClaim } from "./useClaim"
import { useFaucet } from "./useFaucet"
import { useWhitelist } from "./useWhitelist"
import { CELO_CHAIN_ID, FUSE_CHAIN_ID } from "@/chain/chain-ids"
import { EVMSigner } from "@/login"

export type UseMultichainGoodDollarOptions = {
  claimConfig: ClaimConfig
  signer?: EVMSigner
  userName?: string
}

export const useMultichainGoodDollar = (
  options: UseMultichainGoodDollarOptions,
) => {
  const { fuseOptions, celoOptions } = useMemo(() => {
    return {
      fuseOptions: { ...options, chainId: FUSE_CHAIN_ID },
      celoOptions: { ...options, chainId: CELO_CHAIN_ID },
    }
  }, [options])

  const fuseWhitelist = useWhitelist(fuseOptions)
  const celoWhitelist = useWhitelist(celoOptions)
  const fuseClaim = useClaim(fuseOptions)
  const celoClaim = useClaim(celoOptions)
  const fuseFaucet = useFaucet(fuseOptions)
  const celoFaucet = useFaucet(celoOptions)

  const whitelists = useMemo(() => {
    if (!fuseWhitelist || !celoWhitelist) {
      return undefined
    }
    return {
      [FUSE_CHAIN_ID]: fuseWhitelist,
      [CELO_CHAIN_ID]: celoWhitelist,
    }
  }, [fuseWhitelist, celoWhitelist]) satisfies
    | undefined
    | Record<ChainId, Whitelist>

  const claims = useMemo(() => {
    if (!fuseClaim || !celoClaim) {
      return undefined
    }
    return {
      [FUSE_CHAIN_ID]: fuseClaim,
      [CELO_CHAIN_ID]: celoClaim,
    }
  }, [fuseClaim, celoClaim]) satisfies undefined | Record<ChainId, Claim>

  const faucets = useMemo(
    () => ({
      [FUSE_CHAIN_ID]: fuseFaucet,
      [CELO_CHAIN_ID]: celoFaucet,
    }),
    [fuseFaucet, celoFaucet],
  ) satisfies Record<ChainId, Faucet>

  return {
    whitelists,
    claims,
    faucets,
  }
}
