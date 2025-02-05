import { useCallback, useMemo } from "react"

import { EVMSigner } from "ethers-utils"
import { ClaimConfig, configureContracts, topWallet } from "gooddollar"

import { ChainId, Faucet } from "./types"

type UseFaucetOptions = {
  claimConfig: ClaimConfig
  chainId: ChainId
  signer?: Pick<EVMSigner, "address">
}

export const useFaucet = ({
  claimConfig,
  chainId,
  signer,
}: UseFaucetOptions): Faucet => {
  const callFaucet = useCallback(
    (gasLimit: bigint | undefined) => {
      if (!signer) {
        throw new Error("No address provided")
      }
      configureContracts(claimConfig.contracts)
      return topWallet(chainId, signer.address, gasLimit)
    },
    [signer, chainId, claimConfig.contracts],
  )

  return useMemo(
    () => ({
      chainId,
      callFaucet,
    }),
    [chainId, callFaucet],
  )
}
