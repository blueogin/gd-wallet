"use client"

import {
  Identify,
  identify,
  init,
  reset,
  setUserId,
  track,
} from "@amplitude/analytics-browser"

import { config } from "@/config"
import type { Balances } from "@/hooks/useTokenBalances/fetchers/balances"
import type { Addresses } from "@/login"
import type { Tokens } from "@/tokens/types"

import type { AnalyticsEvent } from "./types"

const amplitudeApiKey = config.amplitudeConfig.apiKey

if (amplitudeApiKey) {
  init(amplitudeApiKey, undefined, {
    identityStorage: "none",
    logLevel: 0,
    autocapture: {
      attribution: false,
      sessions: true,
      pageViews: {
        trackHistoryChanges: "pathOnly",
      },
    },
  })
}

export const identifyUser = (addresses: Addresses) => {
  if (amplitudeApiKey) {
    const userId = addresses.get("EVM")
    setUserId(userId)

    const identifyUser = new Identify()
    for (const [key, value] of addresses) {
      identifyUser.set("ADDR_" + key, value)
    }
    identify(identifyUser)
  }
}

export const captureEvent = (event: AnalyticsEvent) => {
  const { type, ...rest } = event
  if (amplitudeApiKey) {
    track(type, { ...rest })
  }
}
export const updateNetWorth = (balances: Balances, tokens: Tokens) => {
  if (amplitudeApiKey) {
    // https://amplitude.com/docs/sdks/analytics/browser/browser-sdk-2#user-properties
    //https://amplitude.com/docs/analytics/charts/cart-analysis
    const amplitudeIdentifier = new Identify()
    amplitudeIdentifier.set("valueUsd", Number(balances.aggregatedUsdValue))
    const assets = balances.byUsdValue.map((balance) => ({
      chainId: balance.chainId,
      address: balance.address,
      symbol: tokens.get(balance.chainId)?.get(balance.address)?.symbol ?? "NA",
      amount: Number(balance.amount),
      usdValue: balance.hasValue ? Number(balance.usdValue) : 0,
    }))
    amplitudeIdentifier.set("assets", assets)
    identify(amplitudeIdentifier)
  }
}

export const logout = () => {
  if (amplitudeApiKey) {
    reset()
  }
}

export function useAnalytics() {
  return { identifyUser, captureEvent, updateNetWorth, logout }
}
