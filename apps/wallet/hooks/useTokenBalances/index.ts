"use client"

import { useEffect, useMemo } from "react"
import useSWRImmutable from "swr/immutable"

import { Config } from "./config"
import { getAmounts } from "./fetchers/amounts"
import { type Balances, getBalances } from "./fetchers/balances"
import { getPrices } from "./fetchers/prices"
import { getTokens } from "./fetchers/tokens"
import type { Prices, Tokens } from "@/tokens/types"

const TOKENS_REFRESH_INTERVAL_MS = 1000 * 60 * 60
const PRICES_REFRESH_INTERVAL_MS = 1000 * 60 * 10
const BALANCES_REFRESH_INTERVAL_MS = 1000 * 60

export function useTokenBalances(
  config: Config,
  address: string | undefined,
): {
  isLoading: boolean
  isValidating: boolean
  tokens: Tokens | undefined
  prices: Prices | undefined
  balances: Balances | undefined
  error: Error | undefined
  mutateBalances: () => Promise<unknown>
  mutateTokens: () => Promise<unknown>
} {
  const {
    data: tokens,
    isLoading: isTokensLoading,
    isValidating: isTokensValidating,
    error: tokensError,
    mutate: mutateTokens,
  } = useSWRImmutable([config, "getTokens"], getTokens, {
    refreshInterval: TOKENS_REFRESH_INTERVAL_MS,
    keepPreviousData: true,
  })

  const {
    data: amounts,
    isLoading: isAmountsLoading,
    isValidating: isAmountsValidating,
    error: amountsError,
    mutate: mutateAmounts,
  } = useSWRImmutable(
    address && tokens && [config, tokens, address, "getAmounts"],
    getAmounts,
    {
      refreshInterval: BALANCES_REFRESH_INTERVAL_MS,
      keepPreviousData: true,
    },
  )

  const {
    data: prices,
    // isLoading: isPricesLoading,
    isValidating: isPricesValidating,
    error: pricesError,
  } = useSWRImmutable(amounts && [config, amounts, "getPrices"], getPrices, {
    refreshInterval: PRICES_REFRESH_INTERVAL_MS,
    keepPreviousData: true,
  })

  const balances = useMemo(
    () => amounts && getBalances(amounts, prices),
    [amounts, prices],
  )

  const isLoading = isTokensLoading || isAmountsLoading
  const isValidating =
    isTokensValidating || isPricesValidating || isAmountsValidating

  const error = tokensError || pricesError || amountsError
  useEffect(() => {
    if (error) {
      console.error("useTokenBalances error", error)
    }
  }, [error])

  return {
    tokens,
    prices,
    balances,
    isLoading,
    isValidating,
    error,
    mutateTokens,
    mutateBalances: mutateAmounts,
  }
}
