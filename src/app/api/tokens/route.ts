// /api/tokens
import { type TokensResponse } from "@lifi/sdk"
import { NextResponse } from "next/server"

import { updateCache } from "../storage/vercelStorage"
import {
  getTokensFromCache,
  getTokensFromLiFi,
  modifyLiFiResponse,
} from "./lifiUtils"

export const dynamic = "force-static"
export const revalidate = 3600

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
    const lifiTokens = await getTokensFromLiFi()
    if (lifiTokens == undefined) {
      const cachedLifiTokens = await getTokensFromCache()
      if (!cachedLifiTokens) throw new Error(`Failed to retrieve tokens`)

      return NextResponse.json({ tokens: cachedLifiTokens.tokens }, headers)
    }

    const res = await modifyLiFiResponse(lifiTokens)
    updateCache(res)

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
