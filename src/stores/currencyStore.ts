import { proxy, useSnapshot } from "valtio"
import { subscribeKey } from "valtio/utils"

import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import {
  BITCOIN_CHAIN_ID,
  CELO_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
} from "@/chain/chain-ids"
import { ZERO_ADDRESS } from "@/ethers-utils"
import { pricesStore } from "@/hooks/useTokenBalances/stores/pricesStore"

// Helper functions
const safeParsePrice = (priceStr?: string) =>
  priceStr ? parseFloat(priceStr) || null : null
const calculateExchangeRate = (usdPrice: number | null) =>
  usdPrice && usdPrice > 0 ? 1 / usdPrice : null

export const SUPPORTED_CURRENCIES = ["USD", "BTC", "ETH", "EUR"] as const
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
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

type CurrencyStore = {
  availableCurrencies: readonly CurrencyCode[]
  selectedCurrency: CurrencyCode
  rates: Record<CurrencyCode, number | null>
}

const CURRENCY_STORAGE_KEY = "goodwallet_currency_preference"
const DEFAULT_CURRENCY: CurrencyCode = "USD"

// Get the initial currency from localStorage or use default
const getInitialCurrency = (): CurrencyCode => {
  if (typeof window === "undefined") return DEFAULT_CURRENCY
  try {
    const stored = localStorage.getItem(CURRENCY_STORAGE_KEY)
    // Type-safe check using array.find instead of includes + cast
    const validCurrency = SUPPORTED_CURRENCIES.find(
      (currency) => currency === stored,
    )
    return validCurrency || DEFAULT_CURRENCY
  } catch (e) {
    console.error("Failed to read currency preference", e)
    return DEFAULT_CURRENCY
  }
}

export const currencyStore = proxy<CurrencyStore>({
  availableCurrencies: ["USD"],
  selectedCurrency: getInitialCurrency(),
  rates: {
    USD: 1,
    BTC: null,
    ETH: null,
    EUR: null,
  },
})

const refreshCurrencyRates = () => {
  const prices = pricesStore.prices
  if (!prices) return
  try {
    const btcPrice = safeParsePrice(
      prices.getBy({ chainId: BITCOIN_CHAIN_ID, address: ZERO_ADDRESS }),
    )
    const ethPrice = safeParsePrice(
      prices.getBy({ chainId: ETHEREUM_CHAIN_ID, address: ZERO_ADDRESS }),
    )

    let eurPrice = safeParsePrice(
      prices.getBy({
        chainId: ETHEREUM_CHAIN_ID,
        address: "0x1aBaEA1f7C830bD89Acc67eC4af516284b1bC33c",
      }),
    )

    // Fallback to CELO price if EUR price is not available
    if (!eurPrice) {
      eurPrice = safeParsePrice(
        prices.getBy({
          chainId: CELO_CHAIN_ID,
          address: "0xD8763CBa276a3738E6DE85b4b3bF5FDed6D6cA73",
        }),
      )
    }

    currencyStore.rates.USD = 1
    currencyStore.rates.BTC = calculateExchangeRate(btcPrice)
    currencyStore.rates.ETH = calculateExchangeRate(ethPrice)
    currencyStore.rates.EUR = calculateExchangeRate(eurPrice)

    const availableCurrencies: CurrencyCode[] = []
    for (const currency of SUPPORTED_CURRENCIES) {
      const rate = currencyStore.rates[currency]
      if (rate !== null) {
        availableCurrencies.push(currency)
      }
    }
    currencyStore.availableCurrencies = availableCurrencies
  } catch (e) {
    console.error("Failed to update currency rates", e)
  }
}
// Update exchange rates when prices change
subscribeKey(pricesStore, "prices", refreshCurrencyRates)

// Initialize exchange rates on startup
refreshCurrencyRates()

// Save currency preference
subscribeKey(currencyStore, "selectedCurrency", (currency) => {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency)
  } catch (e) {
    console.error("Failed to save currency preference", e)
  }
})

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
  const symbol = CURRENCY_SYMBOLS[currency]
  const config = getFormatConfig(value, currency)

  if (config.minValue !== undefined && value < config.minValue)
    return `${symbol}<${config.minValue.toFixed(config.decimals)}`

  const formattedValue = config.useSuffix
    ? formatWithSuffix(value, config.decimals)
    : value.toFixed(config.decimals)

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

  const rate = currencyStore.rates[targetCurrency]
  return rate !== null ? numValue * rate : null
}

export const selectCurrency = (currency: CurrencyCode): void => {
  if (currencyStore.availableCurrencies.includes(currency)) {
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
  const selectedCurrency = snapshot.selectedCurrency
  const availableCurrencies = snapshot.availableCurrencies

  const convertUsdValue = (usdValue?: string | number): string => {
    if (usdValue === undefined) return ""

    const usedCurrency = availableCurrencies.includes(selectedCurrency)
      ? selectedCurrency
      : "USD"
    const convertedValue = convertUsdToTarget(usdValue, usedCurrency)
    return convertedValue !== null
      ? formatCurrencyValue(convertedValue, usedCurrency)
      : "NaN"
  }

  return {
    availableCurrencies,
    selectedCurrency: snapshot.selectedCurrency,
    currencySymbols: CURRENCY_SYMBOLS,
    selectCurrency,
    convertUsdValue,
  }
}
