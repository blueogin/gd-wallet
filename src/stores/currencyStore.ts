import { proxy, useSnapshot } from "valtio"
import { subscribeKey } from "valtio/utils"

import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import { BITCOIN_CHAIN_ID, ETHEREUM_CHAIN_ID } from "@/chain/chain-ids"
import { ZERO_ADDRESS } from "@/ethers-utils"
import { pricesStore } from "@/hooks/useTokenBalances/stores/pricesStore"

export const AVAILABLE_CURRENCIES = ["USD", "BTC", "ETH", "EUR"] as const
export type CurrencyCode = (typeof AVAILABLE_CURRENCIES)[number]

export const currencySymbols = {
  USD: "$",
  BTC: "₿",
  ETH: "Ξ",
  EUR: "€",
} as const

export type CurrencyFormatConfig = {
  threshold: number
  decimals: number
  useSuffix?: boolean
  minValue?: number
}

// Common configs that can be reused
const fiatConfig: CurrencyFormatConfig[] = [
  { threshold: 1000000, decimals: 0, useSuffix: true },
  { threshold: 10000, decimals: 0, useSuffix: true },
  { threshold: 1000, decimals: 0 },
  { threshold: 100, decimals: 1 },
  { threshold: 10, decimals: 2 },
  { threshold: 0, decimals: 2, minValue: 0.01 },
]

const cryptoBaseConfig: CurrencyFormatConfig[] = [
  { threshold: 1000, decimals: 2, useSuffix: true },
  { threshold: 100, decimals: 2 },
  { threshold: 10, decimals: 3 },
  { threshold: 1, decimals: 4 },
  { threshold: 0.1, decimals: 5 },
  { threshold: 0.01, decimals: 6 },
]

export const formatConfigs: Record<CurrencyCode, CurrencyFormatConfig[]> = {
  USD: fiatConfig,
  EUR: fiatConfig,
  BTC: [
    ...cryptoBaseConfig,
    { threshold: 0, decimals: 8, minValue: 0.00000001 },
  ],
  ETH: [
    ...cryptoBaseConfig,
    { threshold: 0, decimals: 8, minValue: 0.00000001 },
  ],
}

interface CurrencyStore {
  availableCurrencies: readonly CurrencyCode[]
  selectedCurrency: CurrencyCode
  btcRate: number | null
  ethRate: number | null
  eurRate: number | null
}

const CURRENCY_STORAGE_KEY = "goodwallet_currency_preference"
const DEFAULT_CURRENCY: CurrencyCode = "USD"

// Get the initial currency from localStorage or use default
const getInitialCurrency = (): CurrencyCode => {
  if (typeof window === "undefined") return DEFAULT_CURRENCY
  try {
    const stored = localStorage.getItem(CURRENCY_STORAGE_KEY)
    // Type-safe check using array.find instead of includes + cast
    const validCurrency = AVAILABLE_CURRENCIES.find(
      (currency) => currency === stored,
    )
    return validCurrency || DEFAULT_CURRENCY
  } catch (e) {
    console.error("Failed to read currency preference", e)
    return DEFAULT_CURRENCY
  }
}

export const currencyStore = proxy<CurrencyStore>({
  availableCurrencies: AVAILABLE_CURRENCIES,
  selectedCurrency: getInitialCurrency(),
  btcRate: null,
  ethRate: null,
  eurRate: null,
})

// Save currency preference
subscribeKey(currencyStore, "selectedCurrency", (currency) => {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency)
  } catch (e) {
    console.error("Failed to save currency preference", e)
  }
})

// Update exchange rates when prices change
subscribeKey(pricesStore, "prices", (prices) => {
  if (!prices) return
  try {
    const btcPrice = safeParsePrice(
      prices.getBy({ chainId: BITCOIN_CHAIN_ID, address: ZERO_ADDRESS }),
    )
    const ethPrice = safeParsePrice(
      prices.getBy({ chainId: ETHEREUM_CHAIN_ID, address: ZERO_ADDRESS }),
    )
    const eurPrice = safeParsePrice(
      prices.getBy({
        chainId: ETHEREUM_CHAIN_ID,
        address: "0x1aBaEA1f7C830bD89Acc67eC4af516284b1bC33c",
      }),
    )

    currencyStore.btcRate = calculateExchangeRate(btcPrice)
    currencyStore.ethRate = calculateExchangeRate(ethPrice)
    currencyStore.eurRate = calculateExchangeRate(eurPrice)
  } catch (e) {
    console.error("Failed to update currency rates", e)
  }
})

// Helper functions
const safeParsePrice = (priceStr?: string) =>
  priceStr ? parseFloat(priceStr) || null : null
const calculateExchangeRate = (usdPrice: number | null) =>
  usdPrice && usdPrice > 0 ? 1 / usdPrice : null

// Format currency value with suffix (K, M, B)
const formatWithSuffix = (value: number, decimals: number): string => {
  const suffixes = [
    { threshold: 1000000000, suffix: "B", divisor: 1000000000 },
    { threshold: 1000000, suffix: "M", divisor: 1000000 },
    { threshold: 1000, suffix: "K", divisor: 1000 },
  ]
  const match = suffixes.find((s) => value >= s.threshold)
  return match
    ? `${(value / match.divisor).toFixed(decimals)}${match.suffix}`
    : value.toFixed(decimals)
}

// Get the appropriate format config based on the value and currency
const getFormatConfig = (
  value: number,
  currency: CurrencyCode,
): CurrencyFormatConfig => {
  const configs = formatConfigs[currency]
  return (
    configs.find((config) => value >= config.threshold) ||
    configs[configs.length - 1]
  )
}

// Format currency value
const formatCurrencyValue = (value: number, currency: CurrencyCode): string => {
  const symbol = currencySymbols[currency]
  const config = getFormatConfig(value, currency)

  if (config.minValue !== undefined && value < config.minValue)
    return `${symbol}<${config.minValue.toFixed(config.decimals)}`

  let formattedValue = config.useSuffix
    ? formatWithSuffix(value, config.decimals)
    : value.toFixed(config.decimals)

  // Remove trailing zeros and decimal point if needed
  if (formattedValue.includes(".")) {
    formattedValue = formattedValue.replace(/\.?0+$/, "")
    if (formattedValue.endsWith("."))
      formattedValue = formattedValue.slice(0, -1)
  }

  return `${symbol}${formattedValue}`
}

// Convert USD value to target currency
const convertUsdToTarget = (
  valueInUsd?: string | number,
  targetCurrency?: CurrencyCode,
): number | null => {
  if (valueInUsd === undefined || targetCurrency === undefined) return null
  const numValue =
    typeof valueInUsd === "string" ? parseFloat(valueInUsd) : valueInUsd
  if (isNaN(numValue)) return null

  const rates = {
    USD: 1,
    BTC: currencyStore.btcRate,
    ETH: currencyStore.ethRate,
    EUR: currencyStore.eurRate,
  }

  const rate = rates[targetCurrency]
  return rate !== null ? numValue * rate : null
}

// Exported utility functions
export const formatValueInCurrency = (
  valueInUsd?: string | number,
  currency: CurrencyCode = "USD",
): string => {
  const converted = convertUsdToTarget(valueInUsd, currency)
  return converted === null ? "N/A" : formatCurrencyValue(converted, currency)
}

export const getValueInCurrency = (
  valueInUsd?: string | number,
  currency: CurrencyCode = "USD",
): number => convertUsdToTarget(valueInUsd, currency) ?? 0

export const selectCurrency = (currency: CurrencyCode): void => {
  if (AVAILABLE_CURRENCIES.includes(currency)) {
    const prev = currencyStore.selectedCurrency
    if (prev !== currency) {
      captureEvent({
        type: AnalyticsEventTypes.CurrencySelected,
        currency,
        previousCurrency: prev,
      })
    }
    currencyStore.selectedCurrency = currency
  } else {
    console.warn(`Invalid currency: ${currency}. Using default.`)
    currencyStore.selectedCurrency = DEFAULT_CURRENCY
  }
}

// Hook for consuming currency state
export const useCurrency = () => {
  const snapshot = useSnapshot(currencyStore)

  const convertUsdValue = (usdValue?: string | number): string => {
    if (!usdValue) return ""

    const converted = convertUsdToTarget(
      usdValue,
      currencyStore.selectedCurrency,
    )
    return converted !== null
      ? formatCurrencyValue(converted, currencyStore.selectedCurrency)
      : ""
  }

  return {
    availableCurrencies: currencyStore.availableCurrencies,
    selectedCurrency: snapshot.selectedCurrency,
    currencySymbols,
    selectCurrency,
    convertUsdValue,
  }
}
