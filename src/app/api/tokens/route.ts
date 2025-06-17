// /api/tokens
import { NextResponse } from "next/server"

import { AVAILABLE_CHAINS } from "@/chain/chains"
import { config } from "@/config"
import { lifiChainsStore } from "@/stores/lifiChainsStore"
import { TokenInfo } from "@/tokens/types"

export const dynamic = "force-static"
export const revalidate = 600

type Token = TokenInfo & { priceUSD?: string }

type TokensResponse = {
  tokens: { [chainId: string]: Array<Token & { address: string }> }
}

type TokensByChain = {
  [chainId: number]: { [address: string]: Token }
}

export async function GET() {
  try {
    const supportedChains = await lifiChainsStore.chainsIds
    const c = config.lifiConfig
    const intersection = supportedChains.filter((chainId) =>
      (c.chainIds as number[]).includes(chainId),
    )
    const params = new URLSearchParams()
    params.set("chains", intersection.join(","))
    params.set("chainTypes", c.chainTypes.join(","))
    const url = c.apiUrl + "/tokens?" + params.toString()
    const tokensResponse = await fetch(url)
    if (tokensResponse.status >= 400) {
      throw Error(
        `lifi getTokens request http error code: ${tokensResponse.status}`,
      )
    }
    const { tokens: tokensLifi } =
      (await tokensResponse.json()) as TokensResponse
    const tokens: TokensByChain = {}
    for (const chainIdString in tokensLifi) {
      const tokensOfChainLifi = tokensLifi[chainIdString]
      const chainId = parseInt(chainIdString)
      const chain = AVAILABLE_CHAINS.get(chainId)
      if (!chain) {
        continue
      }
      const tokensOfChain: { [address: string]: Token } = {}
      for (const token of tokensOfChainLifi) {
        tokensOfChain[token.address] = token
      }
      tokens[chainId] = tokensOfChain
    }

    return NextResponse.json(tokens, {
      headers: {
        "Cache-Control": "public, max-age=600",
        "CDN-Cache-Control": "public, max-age=60",
        "Vercel-CDN-Cache-Control": "public, max-age=3600",
      },
    })
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}
