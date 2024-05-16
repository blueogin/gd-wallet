import { ClaimConfig, configureContracts, topWallet } from "gooddollar"

import { FaucetAPI } from "./types"
import { useEffectOnce } from "@/hooks/utils"

type UseFaucetOptions = {
  claimConfig: ClaimConfig
  chainId: number
  address?: string
}

export const useFaucet = ({
  claimConfig,
  chainId,
  address,
}: UseFaucetOptions): FaucetAPI => {
  // Configure GoodDollar contracts
  useEffectOnce(() => {
    configureContracts(claimConfig.contracts)
  }, [claimConfig])

  const callFaucet = async () => {
    if (!address) {
      throw new Error("No address provided")
    }
    await topWallet(chainId, address)
  }

  return {
    callFaucet,
  }
}
