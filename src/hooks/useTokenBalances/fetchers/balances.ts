import { FixedNumber } from "ethers"
import { flatmap, sorted } from "itertools"

import { ETHEREUM } from "ethers-utils/constants"
import { parseAmount } from "ethers-utils/utils"

import { isEqual, toByChain } from "../utils"
import type { BalancesByChain, Prices, TokenBalance } from "@/tokens/types"

type ChainId = number
type Address = string

export type Balances = {
  readonly byChain: BalancesByChain
  readonly byUsdValue: TokenBalance[]
  readonly aggregatedUsdValue: string
  readonly aggregatedEthValue: string
}

/**
 * Mutates balances
 */
export function getBalances(
  amounts: ReadonlyMap<ChainId, ReadonlyMap<Address, FixedNumber>>,
  prices: Prices | undefined,
): Balances {
  const byChain: Balances["byChain"] = toByChain(
    amounts,
    (chainId, address, balance): TokenBalance | undefined => {
      const priceUSD = prices?.get(chainId)?.get(address)
      const usdValue = priceUSD
        ? parseAmount(priceUSD).mul(balance).toString()
        : undefined

      const amount = balance.toString()
      return priceUSD && usdValue
        ? ({
            chainId,
            address,
            amount,
            hasValue: true,
            priceUSD,
            usdValue,
            isEqual,
          } as const)
        : ({ chainId, address, amount, hasValue: false, isEqual } as const)
    },
  )

  // Balances sorted by USD value
  const byUsdValue: Balances["byUsdValue"] = sorted(
    flatmap(byChain.values(), (t) => t.values()),
    (t) => Number(t.hasValue ? t.usdValue : "0"),
    true,
  )

  // Aggregated USD Value
  let aggUsdValueFixedNumber = parseAmount(0)
  for (const t of byUsdValue) {
    if (t.hasValue) {
      aggUsdValueFixedNumber = aggUsdValueFixedNumber.add(
        parseAmount(t.usdValue),
      )
    }
  }
  const aggregatedUsdValue: Balances["aggregatedUsdValue"] =
    aggUsdValueFixedNumber.toString()

  // Aggregated ETH value
  const ethPriceUSD = prices?.get(ETHEREUM)?.native
  let aggEthValueFixedNumber = FixedNumber.fromValue(0)
  if (ethPriceUSD !== undefined) {
    const ethPriceUSDFixedNumber = parseAmount(ethPriceUSD)
    if (ethPriceUSDFixedNumber.value !== BigInt(0)) {
      aggEthValueFixedNumber = aggUsdValueFixedNumber.div(
        ethPriceUSDFixedNumber,
      )
    }
  }
  const aggregatedEthValue: Balances["aggregatedEthValue"] =
    aggEthValueFixedNumber.toString()

  return { byChain, byUsdValue, aggregatedUsdValue, aggregatedEthValue }
}
