"use client"

import { useCallback, useEffect, useMemo } from "react"

import { useTranslation } from "translations"

import { useAmount, useToAddress, useToENS, useTokenId } from "../../hooks/form"
import { useLayoutMainButton } from "../../hooks/layoutMainButton"
import {
  useBroadcastOptions,
  useGasCosts,
  useIsTransactionValid,
  useSelectedTokens,
  useSubmitTransaction,
  useTotalCosts,
} from "../../hooks/transaction"
import { GasFeeRow } from "./GasFeeRow"
import { TotalCostRow } from "./TotalCostRow"
import { Input } from "@/components/Form/Input/Input"
import { Fallback } from "@/components/Snippet/Fallback"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatUSDValue, formatValue } from "@/components/Utils/format"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { useLogger } from "@/hooks/useLogger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"

export default function Page() {
  const { locale, translations } = useTranslation()
  const sendTranslations = translations.send
  useBottomSheetLayout({ title: sendTranslations.titleConfirmSend })
  const log = useLogger()
  const { signer } = useSessionContext()
  const from = signer?.EVM.address

  const [toAddress] = useToAddress()
  const [toENS] = useToENS()
  const [amount] = useAmount()
  const [tokenId] = useTokenId()

  const isTransactionValid = useIsTransactionValid()
  const gotoHome = useRouteTransition(`/${locale}`)

  const isFormReady =
    from !== undefined &&
    toAddress !== undefined &&
    amount !== undefined &&
    tokenId !== undefined

  const {
    isLoading: isTokenBalancesLoading,
    isValidating: isTokenBalancesValiadating,
    error: tokenBalancesError,
    selectedToken,
    selectedTokenBalance,
    selectedNativeToken,
    selectedNativeTokenBalance,
    isSelectedTokenERC20,
  } = useSelectedTokens()

  const isEveryTokenReady =
    selectedToken !== undefined &&
    selectedTokenBalance !== undefined &&
    selectedNativeToken !== undefined &&
    selectedNativeTokenBalance !== undefined &&
    isSelectedTokenERC20 !== undefined

  const {
    data: broadcastOptions,
    error: broadcastOptionsError,
    isLoading: isBroadcastOptionsLoading,
    isValidating: isBroadcastOptionsValidating,
  } = useBroadcastOptions()

  const isValidating =
    isTokenBalancesValiadating || isBroadcastOptionsValidating

  const amountInUsd = useMemo(
    () =>
      amount && selectedTokenBalance
        ? mulWithTokenBalanceUsdPrice(amount, selectedTokenBalance)?.toString()
        : undefined,
    [amount, selectedTokenBalance],
  )

  const gasCosts = useGasCosts()
  const totalCosts = useTotalCosts()

  const submitTransaction = useSubmitTransaction()
  const onNext = useCallback(() => {
    submitTransaction()
    gotoHome()
  }, [gotoHome, submitTransaction])

  useLayoutMainButton({
    label: sendTranslations.confirm,
    onNext,
    disabled: !isTransactionValid || isValidating,
  })

  const isError = tokenBalancesError || broadcastOptionsError

  useEffect(() => {
    if (isError) {
      log.error(
        "error in send flow",
        tokenBalancesError || broadcastOptionsError,
      )
    }
  }, [isError, tokenBalancesError, broadcastOptionsError, log])

  if (isError) {
    return <Fallback showText={sendTranslations.error} />
  }

  const isLoading = isBroadcastOptionsLoading || isTokenBalancesLoading
  const isFallback =
    isLoading ||
    !isFormReady ||
    !isEveryTokenReady ||
    !broadcastOptions ||
    !gasCosts ||
    !totalCosts

  if (isFallback) {
    return <Fallback showLoading={true} />
  }

  return (
    <div className="h-full flex flex-col gap-8">
      <div className="flex flex-col items-center gap-1 self-stretch">
        <div>{sendTranslations.amount}</div>
        <div className="font-semibold">
          <span
            style={{
              fontSize:
                amount && amount.toString().length > 10 ? "20px" : "40px",
            }}
            className="text-gradient-color font-semibold"
          >
            {formatValue(amount, { precision: selectedToken.decimals })}
          </span>
          &nbsp;
          <span className="text-xl text-gray-4">{selectedToken.symbol}</span>
        </div>
        <div>{amountInUsd ? formatUSDValue(amountInUsd) : ""}</div>
      </div>
      <div className="flex flex-col gap-4">
        <Input type="input" label={sendTranslations.from} value={from} />
        <Input
          type="input"
          label={sendTranslations.to}
          value={toENS ?? toAddress ?? ""}
          isValid={true}
        />
      </div>
      <div>
        <GasFeeRow
          selectedNativeToken={selectedNativeToken}
          selectedNativeTokenBalance={selectedNativeTokenBalance}
          maxGasCost={gasCosts.maxGasCost}
          broadcastOptions={broadcastOptions}
        />
        <div className="border-t border-gray-3 my-4"></div>
        <TotalCostRow
          amount={amount}
          selectedToken={selectedToken}
          selectedNativeToken={selectedNativeToken}
          isSelectedTokenERC20={isSelectedTokenERC20}
          totalSelectedNativeTokenValueUnits={
            totalCosts.totalSelectedNativeTokenValueUnits
          }
          totalCostUsd={totalCosts.totalCostUsd}
          isOutOfGas={gasCosts.isOutOfGas}
        />
        {isValidating ? <LoadingSpinner /> : null}
      </div>
      <div className="mt-auto mb-5">
        <h6 className="text-center mb-2">{sendTranslations.sendDisclaimer}</h6>
      </div>
    </div>
  )
}
