"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import { getChainProvider } from "@/chain/provider/provider"
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
  EVM_FAMILY,
  SOLANA_DEVNET_FAMILY,
  SOLANA_FAMILY,
} from "@/chain/types"
import { SecondaryButton } from "@/components/Form/Button/Button"
import { formatTokenValue } from "@/components/Utils/format"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useTranslation } from "@/translations"
import {
  createNotification,
  updateNotification,
} from "@/ui/notifications/notificationStore"

import { SendAmount } from "../components/SendAmount"
import {
  openSendDialog,
  SendConfirmDialog,
} from "../components/SendConfirmDialog/SendConfirmDialog"
import { resetFormData, useFormSnapshot } from "../hooks/form"
import { useSelectedTokens } from "../hooks/transaction"
import { BTCDialogDetails } from "./SendConfirmDialog/BTCDialogDetails"
import { EVMDialogDetails } from "./SendConfirmDialog/EVMDialogDetails"
import { SVMDialogDetails } from "./SendConfirmDialog/SVMDialogDetails"

export function SendReview() {
  const { translations, locale } = useTranslation()
  const sendTranslations = translations.send

  const gotoHome = useRouteTransition(`/${locale}`)

  const useFormSnap = useFormSnapshot()
  const { amount, toAddress } = useFormSnap

  const { prices, mutateBalancesForChain } = useTokenBalances()

  const { selectedToken } = useSelectedTokens()

  const [isValid, setIsValid] = useState(false)

  //TODO : Refactor later, this is a bit ugly but made like this to avoid changing EVM handling too much
  const submitTransaction = useRef<() => Promise<unknown>>(async () => {})
  const setSubmitTransaction = useCallback((fn: () => Promise<unknown>) => {
    submitTransaction.current = fn
  }, [])

  useEffect(() => {
    setIsValid(false)
  }, [selectedToken])

  const handleConfirm = async () => {
    if (!amount || !selectedToken) {
      throw new Error("Amount or selectedToken is missing")
    }

    const status = await openSendDialog()
    if (status !== "accepted") return null

    const formattedAmount = formatTokenValue(amount, selectedToken.symbol)
    const notificationId = createNotification({
      message: `${sendTranslations.sending} ${formattedAmount}`,
      status: "pending",
    })

    submitTransaction
      .current()
      .then(() => {
        const tokenAmount = Number(amount)
        const usdPrice = prices?.getBy(selectedToken)
        const usdAmount = usdPrice ? Number(usdPrice) * tokenAmount : 0
        captureEvent({
          type: AnalyticsEventTypes.SendSucceeded,
          chainId: selectedToken.chainId,
          symbol: selectedToken.symbol,
          tokenAddress: selectedToken.address,
          amount: tokenAmount,
          usdAmount,
        })
        updateNotification({
          id: notificationId,
          message: `${sendTranslations.sendSuccess} ${formattedAmount}`,
          status: "success",
          autoClose: true,
        })

        mutateBalancesForChain(selectedToken.chainId)

        resetFormData()
        gotoHome()
      })
      .catch((error) => {
        captureEvent({
          type: AnalyticsEventTypes.SendFailed,
          chainId: selectedToken.chainId,
          symbol: selectedToken.symbol,
          tokenAddress: selectedToken.address,
          amount: Number(amount),
        })

        const msg = `${sendTranslations.sendFailure} ${formattedAmount}`
        updateNotification({
          id: notificationId,
          message: msg,
          status: "error",
          autoClose: false,
        })
        console.error(msg, error)
      })
      .finally(() => {
        setSubmitTransaction(async () => {})
      })
  }

  const chainProvider = selectedToken && getChainProvider(selectedToken.chainId)
  if (!chainProvider) {
    return null
  }

  const isAddressValid = toAddress && chainProvider.isValidAddress(toAddress)
  const isAmountValid = amount && Number(amount) > 0

  return (
    <>
      <SecondaryButton
        disabled={!isAddressValid || !isAmountValid}
        onClick={handleConfirm}
      >
        {sendTranslations.reviewTxBtnLabel}
      </SecondaryButton>

      <SendConfirmDialog
        acceptBtnLabel={sendTranslations.confirmBtnLabel}
        rejectBtnLabel={sendTranslations.cancelBtnLabel}
        disableAcceptBtn={!isAddressValid || !isAmountValid || !isValid}
      >
        <SendAmount inert={true} />
        {chainProvider.family === EVM_FAMILY ? (
          <EVMDialogDetails
            setSubmitTransaction={setSubmitTransaction}
            setIsValid={setIsValid}
          />
        ) : chainProvider.family === BITCOIN_FAMILY ||
          chainProvider.family === BITCOIN_TESTNET_FAMILY ||
          chainProvider.family === DOGE_FAMILY ||
          chainProvider.family === DOGE_TESTNET_FAMILY ? (
          <BTCDialogDetails
            setSubmitTransaction={setSubmitTransaction}
            setIsValid={setIsValid}
          />
        ) : chainProvider.family === SOLANA_FAMILY ||
          chainProvider.family === SOLANA_DEVNET_FAMILY ? (
          <SVMDialogDetails
            setSubmitTransaction={setSubmitTransaction}
            setIsValid={setIsValid}
          />
        ) : null}
      </SendConfirmDialog>
    </>
  )
}
