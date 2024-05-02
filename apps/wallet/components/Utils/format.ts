const tokenValuePrecision = 5
const maxSymbolLength = 6

export const truncateString = (
  input: string | undefined,
  keepStart = 6,
  keepEnd = 4,
) => {
  if (input === undefined) {
    return ""
  }
  const { length } = input

  return length > keepStart + keepEnd
    ? input.slice(0, keepStart) + "..." + input.slice(input.length - keepEnd)
    : input
}

export const formatValue = (
  value: number | string,
  display:
    | {
        symbol?: string
        precision: number
        useLargeNumberFormat?: boolean
        minimumFraction?: number
        stripIfInteger?: boolean
      }
    | { currency: "USD" | "EUR" | "GBP" },
) => {
  const isCurrency = "currency" in display
  const isSymbol = !isCurrency

  const numberFormat = new Intl.NumberFormat("en-US", {
    style: isCurrency ? "currency" : "decimal",
    currency: isCurrency ? display.currency : undefined,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: isSymbol ? display.minimumFraction : undefined,
    maximumFractionDigits: isSymbol ? display.precision : undefined,
    notation: isSymbol && display.useLargeNumberFormat ? "compact" : "standard",
    useGrouping: true,
    // @ts-expect-error is incorrectly not part of types
    trailingZeroDisplay:
      isSymbol && display.stripIfInteger ? "stripIfInteger" : undefined,
    roundingMode: "trunc",
  })

  const symbolTruncated =
    isSymbol && display.symbol
      ? truncateString(display.symbol, maxSymbolLength, 0)
      : undefined

  const suffix = symbolTruncated ? " " + symbolTruncated : ""

  const valueAsNumber = Number(value)
  const precision = numberFormat.resolvedOptions().maximumFractionDigits
  const inversePrecision = 1 / 10 ** precision
  const isLessThanPrecision =
    valueAsNumber !== 0 && valueAsNumber < inversePrecision
  if (isLessThanPrecision) {
    return "~" + numberFormat.format(inversePrecision) + suffix
  }

  return numberFormat.format(value as never) + suffix
}

export const formatUSDValue = (usdValue: string | number): string => {
  return formatValue(usdValue, { currency: "USD" })
}

export const formatTokenValue = (
  tokenValue: string | number,
  symbol?: string,
): string => formatValue(tokenValue, { symbol, precision: tokenValuePrecision })

export const formatTokenWithUSDValue = (
  tokenValue: string | number,
  usdValue: string | number,
  symbol?: string,
): string => {
  return `(${formatUSDValue(usdValue)}) ${formatTokenValue(tokenValue, symbol)}`
}

export const zeroPad = (num: number) => String(num).padStart(2, "0")
