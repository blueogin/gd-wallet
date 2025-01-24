"use client"

import { useMemo } from "react"

import style from "../SendView.module.css"
import { SendAmount } from "../components/SendAmount"
import {
  SendConfirmDialog,
  openSendDialog,
} from "../components/SendConfirmDialog/SendConfirmDialog"
import { resetFormData, useFormSnapshot } from "../hooks/form"
import {
  useBroadcastOptions,
  useGasCosts,
  useIsTransactionValid,
  useSelectedTokens,
  useSubmitTransaction,
  useTotalCosts,
} from "../hooks/transaction"
import { SecondaryButton } from "@/components/Form/Button/Button"
import {
  formatTokenValue,
  formatTokenWithUSDValue,
  formatUSDValue,
  truncateString,
} from "@/components/Utils/format"
import { formatUnits, parseAmount } from "@/ethers-utils"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export function SendReview() {
  const gasCosts = useGasCosts()
  const totalCosts = useTotalCosts()

  const { translations, locale } = useTranslation()
  const sendTranslations = translations.send

  const gotoHome = useRouteTransition(`/${locale}`)

  const useFormSnap = useFormSnapshot()
  const { toAddress, amount, toEns } = useFormSnap

  const isTransactionValid = useIsTransactionValid()
  const submitTransaction = useSubmitTransaction()

  const {
    selectedNativeTokenBalance,
    selectedToken,
    selectedNativeToken,
    isSelectedTokenERC20,
  } = useSelectedTokens()

  const { data: broadcastOptions } = useBroadcastOptions()

  const handleConfirm = async () => {
    const status = await openSendDialog()
    if (status !== "accepted") return null

    submitTransaction()
    resetFormData()
    gotoHome()
  }

  const maxGasFee = useMemo(() => {
    if (!gasCosts || !selectedNativeTokenBalance || !selectedNativeToken)
      return "N/A"
    const maxGasCostUsd = mulWithTokenBalanceUsdPrice(
      parseAmount(gasCosts?.maxGasCost, selectedNativeToken.decimals),
      selectedNativeTokenBalance,
    )?.toString()

    return maxGasCostUsd !== undefined
      ? formatTokenWithUSDValue(
          formatUnits(gasCosts.maxGasCost, selectedNativeToken.decimals),
          maxGasCostUsd,
          selectedNativeToken.symbol,
        )
      : "N/A"
  }, [gasCosts, selectedNativeTokenBalance, selectedNativeToken])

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
        `(${formatUSDValue(totalCosts.totalCostUsd)}) `}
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
    <>
      {selectedToken ? (
        <SecondaryButton disabled={!isTransactionValid} onClick={handleConfirm}>
          {sendTranslations.reviewTxBtnLabel}
        </SecondaryButton>
      ) : null}

      <SendConfirmDialog
        acceptBtnLabel={sendTranslations.confirmBtnLabel}
        rejectBtnLabel={sendTranslations.cancelBtnLabel}
        disableAcceptBtn={!isTransactionValid}
      >
        <SendAmount inert={true} />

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
              {sendTranslations.insufficientResourcesForGas(
                selectedNativeToken?.symbol ?? "",
              )}
            </Typography>
          )}
        </div>
      </SendConfirmDialog>
    </>
  )
}
