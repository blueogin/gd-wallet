// /api/tokens
import { type TokensResponse } from "@lifi/sdk"
import { NextResponse } from "next/server"

import { AVAILABLE_CHAINS } from "@/chain/chains"
import { config } from "@/config"
import { lifiChainsStore } from "@/stores/lifiChainsStore"

export const dynamic = "force-static"
export const revalidate = 600

type ClientResponse = TokensResponse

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
    const liFiAPIResponse = await fetch(url)
    if (liFiAPIResponse.status >= 400) {
      throw Error(
        `lifi getTokens request http error code: ${liFiAPIResponse.status}`,
      )
    }
    const { tokens: tokensLifi } =
      (await liFiAPIResponse.json()) as TokensResponse
    const formattedTokens: ClientResponse["tokens"] = {}

    for (const chainIdString in tokensLifi) {
      const chainId = parseInt(chainIdString)
      const chain = AVAILABLE_CHAINS.get(chainId)
      if (!chain) {
        continue
      }
      const tokensOfChain = tokensLifi[chainIdString]
      formattedTokens[chainIdString] = tokensOfChain
    }

    return NextResponse.json(
      { tokens: formattedTokens },
      {
        headers: {
          "Cache-Control": "public, max-age=600",
          "CDN-Cache-Control": "public, max-age=60",
          "Vercel-CDN-Cache-Control": "public, max-age=3600",
        },
      },
    )
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}
