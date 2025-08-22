// /api/tokens
import type { TokensResponse } from "@lifi/sdk"
import { NextResponse } from "next/server"

import { capture } from "../tracking/amplitude"
import { getTokensFromLiFi } from "./lifiUtils"
import { pgLiteContext } from "./pgLiteContext"
import {
  addFallbackTokens,
  mutateApplyBlacklist,
  mutateRemoveUnavailableChains,
} from "./tokenUtils"
import type { StorageContext, UpsertTokens } from "./types"
import { vercelCacheContext } from "./vercelCacheContext"
import { AnalyticsEventTypes } from "@/analytics/types"
import { config } from "@/config"

export const dynamic = "force-static"
export const revalidate = 3600 // 1 hour

const headers = {
  headers: {
    "Cache-Control": `public, max-age=${revalidate}`,
  },
}

const context = config.env === "production" ? vercelCacheContext : pgLiteContext

export async function GET() {
  try {
    try {
      //TODO move update to Chron Job
      await updateTokens(context)
    } catch (e) {
      console.log("Could not update tokens", e)
    }
    const tokens = await getTokens(context)
    const amountOfTokens = Object.values(tokens).reduce(
      (total, tokensPerChain) => (total += tokensPerChain.length),
      0,
    )
    console.log("served tokens", amountOfTokens)

    capture({
      type: AnalyticsEventTypes.TokensSavedPerChain,
      amountOfTokens,
    })

    return NextResponse.json({ tokens }, headers)
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}

const getTokens = async (context: Pick<StorageContext, "getAll">) => {
  const tokens = await context.getAll()
  mutateApplyBlacklist(tokens)
  mutateRemoveUnavailableChains(tokens)
  return tokens
}

const updateTokens = async (context: Pick<StorageContext, "upsert">) => {
  const tokensResponseFromLifi = await getTokensFromLiFi()
  await addFallbackTokens(tokensResponseFromLifi)
  const upsertTokens = convertFromLiFiToUpsert(tokensResponseFromLifi)
  await context.upsert(upsertTokens)
}

const convertFromLiFiToUpsert = (tokens: TokensResponse): UpsertTokens => {
  const now = Date.now()
  const res: UpsertTokens = {}

  for (const [chainId, tokensInChain] of Object.entries(tokens.tokens)) {
    for (const token of tokensInChain) {
      if (res[chainId]) {
        res[chainId].push({
          ...token,
          updatedAt: now,
        })
      } else {
        res[chainId] = [{ ...token, updatedAt: now }]
      }
    }
  }

  return res
}
