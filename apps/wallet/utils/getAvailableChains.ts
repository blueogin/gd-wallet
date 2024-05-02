import { getChainName } from "ethers-utils"

import { getDefaultChain } from "./getDefaultChain"

export function getAvailableChains(chainIds: number[]) {
  return [
    getDefaultChain(),
    ...chainIds.map((chainId) => ({
      chainId: chainId,
      chainName: getChainName(chainId),
    })),
  ]
}
