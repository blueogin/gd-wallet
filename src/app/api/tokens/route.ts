// /api/tokens
import { type TokensResponse } from "@lifi/sdk"
import { NextResponse } from "next/server"

import {
  getTokensFromCache,
  getTokensFromLiFi,
  getTokensResponse,
} from "./lifiUtils"

export const dynamic = "force-static"
export const revalidate = 3600 // 1 hour

export type TokensResponseWithTimestamps = TokensResponse & {
  chainUpdateTimestampMS: { [chainId: number]: number }
}

const headers = {
  headers: {
    "Cache-Control": `public, max-age=${revalidate}`,
  },
}

export async function GET() {
  try {
    const tokensFromLifi = await getTokensFromLiFi()
    const tokensFromCache = await getTokensFromCache()
    if (!tokensFromLifi && !tokensFromCache) {
      throw new Error(`Failed to retrieve tokens`)
    }

    const res = await getTokensResponse(tokensFromLifi, tokensFromCache)
    return NextResponse.json(
      {
        tokens: res.tokens,
      },
      headers,
    )
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}
