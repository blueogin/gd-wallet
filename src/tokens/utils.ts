import { type BigNumberish, FixedNumber } from "ethers/utils"

import { parseAmount } from "ethers-utils"

import type { BaseTokenIdentifier, TokenBalance } from "./types"

export function isEqual(
  tokenA: BaseTokenIdentifier,
  tokenB: BaseTokenIdentifier,
) {
  return tokenA.address === tokenB.address && tokenA.chainId === tokenB.chainId
}

export const mulWithTokenBalanceUsdPrice = (
  amount: BigNumberish | FixedNumber,
  tokenBalance: TokenBalance,
): FixedNumber | undefined => {
  if (!tokenBalance.hasValue) {
    return
  }
  const parsedPriceUSD = parseAmount(tokenBalance.priceUSD)
  const parsedAmount =
    amount instanceof FixedNumber ? amount : parseAmount(amount)
  const result = parsedPriceUSD.mul(parsedAmount)

  return result
}
