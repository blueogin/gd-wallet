import { useEffect, useMemo } from "react"

import { formatTokenValue, truncateString } from "@/components/Utils/format"
import { formatUnits, parseAmount } from "@/ethers-utils"
import { useCurrency } from "@/stores/currencyStore"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

import {
  useBroadcastOptions,
  useGasCosts,
  useIsTransactionValid,
  useSubmitTransaction,
  useTotalCosts,
} from "../../hooks/evmTransaction"
import { useFormSnapshot } from "../../hooks/form"
import { useSelectedTokens } from "../../hooks/transaction"
import style from "../../SendView.module.css"
import type { DetailsProps } from "./types"

export const EVMDialogDetails = ({
  setSubmitTransaction,
  setIsValid,
}: DetailsProps) => {
  const gasCosts = useGasCosts()
  const totalCosts = useTotalCosts()

  const { translations } = useTranslation()
  const sendTranslations = translations.send
  const { convertUsdValue } = useCurrency()

  const useFormSnap = useFormSnapshot()
  const { toAddress, amount, toEns } = useFormSnap

  const submitTransaction = useSubmitTransaction()
  const isTransactionValid = useIsTransactionValid()

  useEffect(() => {
    setIsValid(isTransactionValid)
  }, [setIsValid, isTransactionValid])

  const {
    selectedNativeTokenBalance,
    selectedToken,
    selectedNativeToken,
    isSelectedTokenERC20,
  } = useSelectedTokens()

  const { data: broadcastOptions } = useBroadcastOptions()

  useEffect(() => {
    setSubmitTransaction(submitTransaction)
  }, [submitTransaction, setSubmitTransaction])

  const maxGasFee = useMemo(() => {
    if (!gasCosts || !selectedNativeTokenBalance || !selectedNativeToken)
      return "N/A"
    const maxGasCostUsd = mulWithTokenBalanceUsdPrice(
      parseAmount(gasCosts?.maxGasCost, selectedNativeToken.decimals),
      selectedNativeTokenBalance,
    )?.toString()

    const formattedGasAmount = formatUnits(
      gasCosts.maxGasCost,
      selectedNativeToken.decimals,
    )

    return maxGasCostUsd !== undefined
      ? `(${convertUsdValue(maxGasCostUsd)}) ${formatTokenValue(formattedGasAmount, selectedNativeToken.symbol)}`
      : "N/A"
  }, [
    gasCosts,
    selectedNativeTokenBalance,
    selectedNativeToken,
    convertUsdValue,
  ])

  const maxFeePerGas = formatTokenValue(
    parseAmount(
      broadcastOptions?.type === 0
        ? broadcastOptions.gasPrice
        : (broadcastOptions?.maxFeePerGas ?? 0),
      9,
    ).toString(),
    "GWEI",
  )

  const totalCost = (
    <>
      {totalCosts?.totalCostUsd &&
        `(${convertUsdValue(totalCosts.totalCostUsd)}) `}
      {formatTokenValue(
        parseAmount(
          totalCosts?.totalSelectedNativeTokenValueUnits ?? 0,
          selectedNativeToken?.decimals,
        ).toString(),
        selectedNativeToken?.symbol,
      )}
      {isSelectedTokenERC20 &&
        ` + ${formatTokenValue(amount ?? 0, selectedToken?.symbol ?? "")}`}
    </>
  )

  return (
    <div>
      <div className={style.sendReviewInfo}>
        <div className={style.sendReviewInfoLine}>
          <Typography style="14-600" color="--color-grey" align="left">
            {sendTranslations.to}
          </Typography>
          <Typography style="14-400" align="right">
            {toEns
              ? `(${toEns}) ${truncateString(toAddress, 6, 6)}`
              : truncateString(toAddress, 8, 8)}
          </Typography>
        </div>

        <div className={style.sendReviewInfoLine}>
          <Typography style="14-600" color="--color-grey" align="left">
            {sendTranslations.maxGasFee}
          </Typography>
          <Typography style="14-400" align="right">
            {maxGasFee}
          </Typography>
        </div>

        <div className={style.sendReviewInfoLine}>
          <Typography style="14-600" color="--color-grey" align="left">
            {sendTranslations.maxFeePerGas}
          </Typography>
          <Typography style="14-400" align="right">
            {maxFeePerGas}
          </Typography>
        </div>

        <div className={style.sendReviewInfoLine}>
          <Typography style="14-600" color="--color-grey" align="left">
            {sendTranslations.totalCost}
          </Typography>
          <Typography style="14-400" align="right">
            {totalCost}
          </Typography>
        </div>
      </div>

      <div className={style.sendReviewDisclaimer}>
        {isTransactionValid ? (
          <Typography style="12-400" color="--color-grey" align="center">
            {sendTranslations.sendDisclaimer}
          </Typography>
        ) : (
          <Typography style="12-400" color="--color-red" align="center">
            {sendTranslations.insufficientResourcesForNetworkCost(
              selectedNativeToken?.symbol ?? "",
              true,
            )}
          </Typography>
        )}
      </div>
    </div>
  )
}
