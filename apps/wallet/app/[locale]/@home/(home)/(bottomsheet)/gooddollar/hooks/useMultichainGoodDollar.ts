import { useMemo } from "react"

import { CELO, FUSE } from "ethers-utils"
import { ClaimConfig } from "gooddollar"

import { ChainId, Claim, Faucet, Whitelist } from "./types"
import { useClaim } from "./useClaim"
import { useFaucet } from "./useFaucet"
import { useWhitelist } from "./useWhitelist"
import { EVMSigner } from "@/login"

export type UseMultichainGoodDollarOptions = {
  claimConfig: ClaimConfig
  address?: string
  signer?: EVMSigner
  userName?: string
}

export const useMultichainGoodDollar = (
  options: UseMultichainGoodDollarOptions,
) => {
  const { fuseOptions, celoOptions } = useMemo(() => {
    return {
      fuseOptions: { ...options, chainId: FUSE },
      celoOptions: { ...options, chainId: CELO },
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
      [FUSE]: fuseWhitelist,
      [CELO]: celoWhitelist,
    }
  }, [fuseWhitelist, celoWhitelist]) satisfies
    | undefined
    | Record<ChainId, Whitelist>

  const claims = useMemo(() => {
    if (!fuseClaim || !celoClaim) {
      return undefined
    }
    return {
      [FUSE]: fuseClaim,
      [CELO]: celoClaim,
    }
  }, [fuseClaim, celoClaim]) satisfies undefined | Record<ChainId, Claim>

  const faucets = useMemo(
    () => ({
      [FUSE]: fuseFaucet,
      [CELO]: celoFaucet,
    }),
    [fuseFaucet, celoFaucet],
  ) satisfies Record<ChainId, Faucet>

  return {
    whitelists,
    claims,
    faucets,
  }
}
