"use client"

import { BroadcastOptions, formatUnits, parseAmount } from "ethers-utils"
import { useTranslation } from "translations"

import { Row } from "./Row"
import { InfoButton } from "@/components/Form/Button/Button"
import {
  formatTokenValue,
  formatTokenWithUSDValue,
} from "@/components/Utils/format"
import { useLogger } from "@/hooks/useLogger"
import { type TokenBalance, type TokenInfo } from "@/tokens/types"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"

type GasCostsRowProps = {
  selectedNativeToken: TokenInfo
  selectedNativeTokenBalance: TokenBalance
  broadcastOptions: BroadcastOptions
  maxGasCost: bigint
}

export const GasFeeRow = ({
  selectedNativeToken: { decimals, symbol },
  selectedNativeTokenBalance,
  broadcastOptions,
  maxGasCost,
}: GasCostsRowProps) => {
  const { translations } = useTranslation()
  const log = useLogger()

  const onInfoClick = () => log.warn("TODO: info")
  const maxFeePerGasUnits =
    broadcastOptions &&
    (broadcastOptions.type === 0
      ? broadcastOptions.gasPrice
      : broadcastOptions.maxFeePerGas)

  const maxFeePerGasGwei =
    decimals === 18 ? parseAmount(maxFeePerGasUnits, 9).toString() : undefined

  const maxGasCostUsd = mulWithTokenBalanceUsdPrice(
    parseAmount(maxGasCost, decimals),
    selectedNativeTokenBalance,
  )?.toString()

  return (
    <Row
      node1={
        <>
          {translations.send.maxGasFee} <InfoButton onClick={onInfoClick} />
        </>
      }
      node2={broadcastOptions.type !== 2 && "Legacy Transaction"}
      node3={
        maxGasCostUsd !== undefined
          ? formatTokenWithUSDValue(
              formatUnits(maxGasCost, decimals),
              maxGasCostUsd,
              symbol,
            )
          : "N/A"
      }
      node4={
        maxFeePerGasGwei && (
          <>
            {`${translations.send.maxFeePerGas} `}
            <span className="text-white">
              {formatTokenValue(maxFeePerGasGwei, "GWEI")}
            </span>
          </>
        )
      }
    />
  )
}
