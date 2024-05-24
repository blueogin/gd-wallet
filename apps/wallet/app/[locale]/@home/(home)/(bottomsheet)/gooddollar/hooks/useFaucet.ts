import { useCallback, useMemo } from "react"

import { ClaimConfig, configureContracts, topWallet } from "gooddollar"

import { ChainId, Faucet } from "./types"

type UseFaucetOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  address?: string
}

export const useFaucet = ({
  claimConfig,
  chainId,
  address,
}: UseFaucetOptions): Faucet => {
  const callFaucet = useCallback(async () => {
    if (!address) {
      throw new Error("No address provided")
    }
    configureContracts(claimConfig.contracts)
    await topWallet(chainId, address)
  }, [address, chainId, claimConfig.contracts])

  return useMemo(
    () => ({
      chainId,
      callFaucet,
    }),
    [chainId, callFaucet],
  )
}
