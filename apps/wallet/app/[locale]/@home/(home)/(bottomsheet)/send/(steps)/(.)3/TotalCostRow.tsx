"use client"

import { parseAmount } from "ethers-utils"
import { useTranslation } from "translations"

import { Row } from "./Row"
import { formatTokenValue, formatUSDValue } from "@/components/Utils/format"
import { TokenInfo } from "@/tokens/types"

type TotalCostsRowProps = {
  amount: string
  selectedToken: TokenInfo
  selectedNativeToken: TokenInfo
  isSelectedTokenERC20: boolean
  totalSelectedNativeTokenValueUnits: bigint
  totalCostUsd: string | undefined
  isOutOfGas: boolean
}

export const TotalCostRow = ({
  amount,
  selectedToken,
  selectedNativeToken,
  isSelectedTokenERC20,
  totalSelectedNativeTokenValueUnits,
  totalCostUsd,
  isOutOfGas,
}: TotalCostsRowProps) => {
  const { translations } = useTranslation()
  const totalCostsFormatted = [
    totalCostUsd ? `(${formatUSDValue(totalCostUsd)})` : "",
    formatTokenValue(
      parseAmount(
        totalSelectedNativeTokenValueUnits,
        selectedNativeToken.decimals,
      ).toString(),
      selectedNativeToken.symbol,
    ),
    isSelectedTokenERC20
      ? `+ ${formatTokenValue(amount, selectedToken.symbol)}`
      : "",
  ].join(" ")

  return (
    <Row
      node1={translations.send.totalCost}
      node3={totalCostsFormatted}
      node4={
        isOutOfGas && (
          <span className="text-goodwallet-error">
            {`${translations.send.insufficientResourcesForGas(selectedNativeToken.symbol)}`}
          </span>
        )
      }
    />
  )
}
