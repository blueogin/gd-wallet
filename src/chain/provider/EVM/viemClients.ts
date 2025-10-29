import { createPublicClient, http, type PublicClient } from "viem"

import { AVAILABLE_CHAINS } from "@/chain/chains"

const cache: Map<string, PublicClient> = new Map()

export const getViemClient = (
  chainId: number,
  rpcUrl?: string,
): PublicClient => {
  const cacheKey = `${chainId}-${rpcUrl ?? "default"}`
  const cachedElement = cache.get(cacheKey)
  if (cachedElement) {
    return cachedElement
  }

  const chain = AVAILABLE_CHAINS.get(chainId)
  if (!chain) {
    throw new Error(`Chain ID '${chainId}' is not supported`)
  }

  const client = createPublicClient({
    chain,
    transport: http(rpcUrl),
  })
  cache.set(cacheKey, client)
  return client
}
