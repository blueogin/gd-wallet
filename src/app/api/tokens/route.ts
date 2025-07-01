// /api/tokens
import { type TokensResponse } from "@lifi/sdk"
import { NextResponse } from "next/server"

import { modifyLiFiResponse } from "./lifitUtils"
import { config } from "@/config"
import { lifiChainsStore } from "@/stores/lifiChainsStore"
import { updateCache } from "../storage/vercelStorage"

export const dynamic = "force-static"
export const revalidate = 3600

export type TokensResponseWithTimestamps = TokensResponse & {
  chainUpdateTimestampMS: { [chainId: number]: number }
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

    const liFiAPIResponse = await fetch(url)
    if (liFiAPIResponse.status >= 400) {
      throw Error(
        `lifi getTokens request http error code: ${liFiAPIResponse.status}`,
      )
    }
    const lifiParsedResponse = (await liFiAPIResponse.json()) as TokensResponse
    const res = await modifyLiFiResponse(lifiParsedResponse)

    updateCache(res)

    return NextResponse.json({
      tokens: res.tokens
    }, {
      headers: {
        "Cache-Control": `public, max-age=${revalidate}`
      },
    })
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}
