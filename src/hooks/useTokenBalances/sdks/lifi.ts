import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { SOLANA_NATIVE_ADDRESS, ZERO_ADDRESS } from "@/ethers-utils"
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
        if (chain.family === "EVM") {
          tokensOfChain.set(token.address, token)
          continue
        }

        if (chain.family === "SOLANA" || chain.family === "SOLANA_DEVNET") {
          //Native Token
          if (token.address === SOLANA_NATIVE_ADDRESS) {
            tokensOfChain.set(ZERO_ADDRESS, token)
            break
          }
          continue
        }

        tokensOfChain.set(ZERO_ADDRESS, token)
      }
    }

    tokens.set(chainId, tokensOfChain)
  }

  return tokens
}
