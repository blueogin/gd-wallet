import type { Provider } from "ethers/providers"
import { isEmpty, memoize } from "lodash"

import { rpcUrls } from "./config"

export const getProvider = memoize(
  async (chainId: number): Promise<Provider> => {
    if (isEmpty(rpcUrls)) {
      throw new Error(`No RPC-URLs configured`)
    }

    const chain = String(chainId)
    const rpcUrl = rpcUrls[chain]

    if (!rpcUrl) {
      throw new Error(`Chain ID '${chainId}' is not supported`)
    }

    const { JsonRpcProvider } = await import("ethers/providers")

    return new JsonRpcProvider(rpcUrl)
  },
)
