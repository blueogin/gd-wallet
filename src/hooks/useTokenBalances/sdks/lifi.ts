import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { ZERO_ADDRESS } from "@/ethers-utils"
import { lifiChainsStore } from "@/stores/lifiChainsStore"
import { TokenInfo } from "@/tokens/types"

type ChainId = number
type Address = string
type Token = TokenInfo & { priceUSD?: string }

type TokensResponse = {
  tokens: { [chainId: string]: Array<Token & { address: string }> }
}

export async function getTokens(
  chainIds: ChainId[],
  chainTypes: string[],
  apiUrl: string,
  extraParams?: Record<string, string>,
): Promise<Map<ChainId, Map<Address, Token>>> {
  const supportedChains = await lifiChainsStore.chainsIds

  const intersection = supportedChains.filter((chainId) =>
    chainIds.includes(chainId),
  )

  //Query tokens
  const params = new URLSearchParams(extraParams)
  params.set("chains", intersection.join(","))
  params.set("chainTypes", chainTypes.join(","))
  const url = apiUrl + "/tokens?" + params.toString()
  const tokensResponse = await fetch(url)
  if (tokensResponse.status >= 400) {
    throw Error(
      `lifi getTokens request http error code: ${tokensResponse.status}`,
    )
  }

  const { tokens: tokensLifi } = (await tokensResponse.json()) as TokensResponse

  const tokens = new Map<ChainId, Map<Address, Token>>()
  for (const chainIdString in tokensLifi) {
    const tokensOfChainLifi = tokensLifi[chainIdString]
    const chainId = parseInt(chainIdString)

    const tokensOfChain = new NormalizedAddressMap<Address, Token>()
    for (const token of tokensOfChainLifi) {
      const chain = AVAILABLE_CHAINS.get(chainId)
      if (chain) {
        const address = chain.family === "EVM" ? token.address : ZERO_ADDRESS
        tokensOfChain.set(address, token)
      }
    }

    tokens.set(chainId, tokensOfChain)
  }

  return tokens
}
