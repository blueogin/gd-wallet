import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { TokenInfo } from "@/tokens/types"

type ChainId = number
type Address = string
type Token = TokenInfo & { priceUSD?: string }

export async function getTokens(
  chainIds: ChainId[],
  apiUrl: string,
  extraParams?: Record<string, string>,
): Promise<Map<ChainId, Map<Address, Token>>> {
  const params = new URLSearchParams(extraParams)
  params.set("chains", chainIds.join(","))

  const url = apiUrl + "/tokens?" + params.toString()

  const resp = await fetch(url)
  if (resp.status >= 400) {
    throw Error(`lifi getTokens request http error code: ${resp.status}`)
  }

  type Response = {
    tokens: { [chainId: string]: Array<Token & { address: string }> }
  }
  const { tokens: tokensLifi } = (await resp.json()) as Response

  const tokens = new Map<ChainId, Map<Address, Token>>()
  for (const chainId in tokensLifi) {
    const tokensOfChainLifi = tokensLifi[chainId]
    const tokensOfChain = new NormalizedAddressMap<Address, Token>()
    for (const token of tokensOfChainLifi) {
      tokensOfChain.set(token.address, token)
    }

    tokens.set(parseInt(chainId), tokensOfChain)
  }

  return tokens
}
