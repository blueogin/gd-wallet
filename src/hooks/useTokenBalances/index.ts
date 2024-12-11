"use client"

import { useDebouncedCallback } from "@react-hookz/web"
import { useEffect, useMemo } from "react"
import useSWRImmutable from "swr/immutable"

import { Config } from "./config"
import { getAmounts } from "./fetchers/amounts"
import { type Balances, getBalances } from "./fetchers/balances"
import { getPrices } from "./fetchers/prices"
import { getTokens } from "./fetchers/tokens"
import type { Prices, Tokens } from "@/tokens/types"

const TOKENS_REFRESH_INTERVAL_MS = 1000 * 60 * 60
const BALANCES_REFRESH_INTERVAL_MS = 1000 * 60 * 3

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
  mutateBalances: () => void
} {
  const {
    data: tokens,
    isLoading: isTokensLoading,
    isValidating: isTokensValidating,
    error: tokensError,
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
    //tokens so we wait until it can be served from disk-cache
  } = useSWRImmutable(tokens && [config, "getPrices"], getPrices, {
    refreshInterval: TOKENS_REFRESH_INTERVAL_MS,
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

  //Debounce mutate function to cut down on the number of requests when e.g. doing multi-claims
  const mutateBalances = useDebouncedCallback(
    () => mutateAmounts(),
    [mutateAmounts],
    3000,
    10000,
  )

  return {
    tokens,
    prices,
    balances,
    isLoading,
    isValidating,
    error,
    mutateBalances,
  }
}
