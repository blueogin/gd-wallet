import { isAddress } from "ethers/address"
import { formatUnits, parseUnits } from "ethers/utils"
import { useCallback } from "react"
import { SWRConfiguration, SWRResponse } from "swr"
import { default as useSWRImmutable } from "swr/immutable"

import {
  BroadcastOptions,
  BroadcastRequest,
  craftERC20TransferCalldata,
  estimateGasLimit,
  estimateTypeAndFees,
  isAmountSafe,
  parseAmount,
  sendTx,
} from "ethers-utils"
import { useTranslation } from "translations"

import { useAmount, useToAddress, useTokenId } from "./form"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { formatTokenValue } from "@/components/Utils/format"
import { config } from "@/config"
import { addPropagatingTx } from "@/hooks/useLedger"
import { TxDirection } from "@/hooks/useLedger/types"
import { useLogger } from "@/hooks/useLogger"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { useNotifications } from "@/services/notifications/useNotifications"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"

const defaultERC20GasLimit = BigInt(100_000)
const defaultNativeGasLimit = BigInt(21_000)

const useTokenBalancesConfigured = () => {
  const { signer } = useSessionContext()

  return useTokenBalances(config, signer?.EVM.address)
}

export const useSelectedTokens = () => {
  const [tokenId] = useTokenId()
  const { balances, tokens, isLoading, isValidating, error } =
    useTokenBalancesConfigured()

  const selectedToken = tokenId && tokens?.getBy(tokenId)
  const selectedTokenBalance = tokenId && balances?.byChain.getBy(tokenId)

  const selectedNativeToken = tokenId && tokens?.getNativeBy(tokenId)
  const selectedNativeTokenBalance =
    tokenId && balances?.byChain.getNativeBy(tokenId)

  const isSelectedTokenERC20 =
    selectedToken &&
    selectedNativeToken &&
    !selectedToken.isEqual(selectedNativeToken)

  return {
    isLoading,
    isValidating,
    error,
    selectedToken,
    selectedTokenBalance,
    selectedNativeToken,
    selectedNativeTokenBalance,
    isSelectedTokenERC20,
  }
}

const useAmountUnits = () => {
  const { selectedToken } = useSelectedTokens()
  const [amount] = useAmount()

  if (!selectedToken || !amount) {
    return
  }

  return parseUnits(amount, selectedToken.decimals)
}

export const useAmountLimits = () => {
  const {
    selectedToken,
    selectedNativeToken,
    selectedTokenBalance,
    isSelectedTokenERC20,
  } = useSelectedTokens()
  const gasCosts = useGasCosts()
  if (gasCosts?.isOutOfGas) {
    return {
      minAmount: "0",
      maxAmount: "0",
    }
  }

  if (
    !selectedToken ||
    !selectedTokenBalance ||
    !selectedNativeToken ||
    isSelectedTokenERC20 === undefined
  ) {
    return undefined
  }

  const minAmount = parseAmount(1, selectedToken.decimals).toString()

  let maxAmount = selectedTokenBalance.amount
  if (!isSelectedTokenERC20 && gasCosts !== undefined) {
    maxAmount = parseAmount(selectedTokenBalance.amount)
      .sub(parseAmount(gasCosts.maxGasCost, selectedNativeToken.decimals))
      .toString()
  }

  return {
    minAmount,
    maxAmount,
  }
}

const useBroadcastRequest = () => {
  const [to] = useToAddress()
  const amountUnits = useAmountUnits()

  const { selectedToken, isSelectedTokenERC20 } = useSelectedTokens()

  const formIsReady = selectedToken

  return useSWRImmutable(
    formIsReady ? [to, amountUnits, selectedToken, isSelectedTokenERC20] : null,
    ([_to, _amountUnits, selectedToken, isSelectedTokenERC20]) => {
      const chainId = selectedToken.chainId
      const amountUnits = _amountUnits ?? BigInt(0)
      const to = _to ?? "0x0"

      const callData: BroadcastRequest["data"] = isSelectedTokenERC20
        ? craftERC20TransferCalldata(to, amountUnits)
        : undefined
      const broadcastRequest: BroadcastRequest = {
        chainId,
        to: isSelectedTokenERC20 ? selectedToken.address : to,
        value: isSelectedTokenERC20 ? BigInt(0) : amountUnits,
        data: callData,
      }

      return broadcastRequest
    },
    { keepPreviousData: true },
  )
}

export const useBroadcastOptions = () => {
  const [tokenId] = useTokenId()
  const selectedChainId = tokenId?.chainId

  return useEstimateTypeAndFees(selectedChainId)
}

const useGasLimit = () => {
  const { isSelectedTokenERC20 } = useSelectedTokens()
  const { data: broadcastRequest } = useBroadcastRequest()
  const { signer } = useSessionContext()
  const from = signer?.EVM.address
  return useSWRImmutable(
    broadcastRequest && from && isSelectedTokenERC20 !== undefined
      ? [broadcastRequest, from, isSelectedTokenERC20, "estimateGasLimit"]
      : null,
    async ([broadcastRequest, from, isSelectedTokenERC20]) => {
      const defaultGasLimit = isSelectedTokenERC20
        ? defaultERC20GasLimit
        : defaultNativeGasLimit
      return (await estimateGasLimit(from, broadcastRequest)) ?? defaultGasLimit
    },
    { keepPreviousData: true },
  )
}

export const useGasCosts = () => {
  const amountUnits = useAmountUnits() ?? BigInt(0)

  const { data: broadcastOptions } = useBroadcastOptions()
  const maxFeePerGas =
    broadcastOptions &&
    (broadcastOptions.type === 0
      ? broadcastOptions.gasPrice
      : broadcastOptions.maxFeePerGas)

  const { data: gasLimit } = useGasLimit()
  const {
    selectedToken,
    selectedNativeToken,
    selectedNativeTokenBalance,
    isSelectedTokenERC20,
  } = useSelectedTokens()

  if (
    maxFeePerGas === undefined ||
    gasLimit === undefined ||
    !selectedToken ||
    !selectedNativeToken ||
    isSelectedTokenERC20 === undefined
  ) {
    return
  }

  const maxGasCost = gasLimit * maxFeePerGas

  const nativeTokenBalanceUnits = parseUnits(
    selectedNativeTokenBalance?.amount ?? "0",
    selectedNativeToken.decimals,
  )

  const isOutOfGas =
    nativeTokenBalanceUnits <
    maxGasCost + (isSelectedTokenERC20 ? BigInt(0) : amountUnits)

  return {
    maxGasCost,
    isOutOfGas,
  }
}

export const useTotalCosts = () => {
  const [amount] = useAmount()
  const amountUnits = useAmountUnits()
  const {
    selectedToken,
    selectedTokenBalance,
    selectedNativeToken,
    selectedNativeTokenBalance,
    isSelectedTokenERC20,
  } = useSelectedTokens()
  const gasCosts = useGasCosts()

  if (
    amount === undefined ||
    amountUnits === undefined ||
    gasCosts === undefined ||
    selectedToken === undefined ||
    selectedTokenBalance === undefined ||
    selectedNativeToken === undefined ||
    selectedNativeTokenBalance === undefined ||
    isSelectedTokenERC20 === undefined
  ) {
    return
  }

  const selectedTokenAmountInUsd = mulWithTokenBalanceUsdPrice(
    amount,
    selectedTokenBalance,
  )

  const maxGasCostUsd = mulWithTokenBalanceUsdPrice(
    parseAmount(gasCosts.maxGasCost, selectedNativeToken.decimals),
    selectedNativeTokenBalance,
  )

  const totalCostUsd =
    selectedTokenAmountInUsd && maxGasCostUsd
      ? selectedTokenAmountInUsd.add(maxGasCostUsd).toString()
      : undefined
  const totalSelectedTokenValueUnits =
    amountUnits + (isSelectedTokenERC20 ? BigInt(0) : gasCosts.maxGasCost)
  const totalSelectedNativeTokenValueUnits =
    gasCosts.maxGasCost + (isSelectedTokenERC20 ? BigInt(0) : amountUnits)

  return {
    totalCostUsd,
    totalSelectedTokenValueUnits,
    totalSelectedNativeTokenValueUnits,
  }
}

export const useIsTransactionValid = (): boolean => {
  const [to] = useToAddress()
  const [amount] = useAmount()
  const {
    selectedToken,
    selectedTokenBalance,
    selectedNativeToken,
    selectedNativeTokenBalance,
  } = useSelectedTokens()
  const gasCosts = useGasCosts()
  const amountLimits = useAmountLimits()

  const log = useLogger()

  if (
    !to ||
    !amount ||
    !selectedToken ||
    !selectedTokenBalance ||
    !selectedNativeToken ||
    !selectedNativeTokenBalance ||
    !gasCosts ||
    !amountLimits
  ) {
    log.debug("Transaction is not valid: undefined inputs")
    return false
  }

  if (isAddress(to) === false) {
    log.debug("Transaction is not valid: `to` is not a valid address")
    return false
  }

  if (gasCosts.isOutOfGas) {
    log.debug("Transaction is not valid: out of gas")
    return false
  }

  if (!isAmountSafe(amount)) {
    log.debug("Transaction is not valid: amount is not safe")
    return false
  }

  const isAmountZero = parseAmount(amount).isZero()
  if (isAmountZero) {
    log.debug("Transaction is not valid: amount is zero")
    return false
  }

  const isAmountExceedingMax = parseAmount(amount).gt(
    parseAmount(amountLimits.maxAmount),
  )
  if (isAmountExceedingMax) {
    log.debug("Transaction is not valid: amount is exceeding max amount")
    return false
  }

  const isAmountExceedingMin = parseAmount(amount).lt(
    parseAmount(amountLimits.minAmount),
  )
  if (isAmountExceedingMin) {
    log.debug("Transaction is not valid: amount is exceeding min amount")
    return false
  }

  return true
}

export const useSubmitTransaction = () => {
  const { translations } = useTranslation()
  const sendTranslations = translations.send
  const log = useLogger()
  const { captureEvent } = useAnalytics()

  const { signer } = useSessionContext()
  const { createNotification, updateNotification } = useNotifications()

  const { mutateBalances } = useTokenBalancesConfigured()

  const { selectedToken, selectedNativeToken } = useSelectedTokens()
  const [amount] = useAmount()

  const { data: broadcastRequest } = useBroadcastRequest()
  const { data: broadcastOptions } = useBroadcastOptions()
  const { data: gasLimit } = useGasLimit()

  const isTransactionValid = useIsTransactionValid()

  return useCallback(async () => {
    if (isTransactionValid !== true) {
      throw new Error(`Cannot send transaction: transaction is not valid`)
    }

    if (
      !amount ||
      !signer ||
      !selectedToken ||
      !broadcastRequest ||
      !broadcastOptions ||
      gasLimit === undefined
    ) {
      throw new Error(`Cannot send transaction: missing data`)
    }

    const formattedAmount = formatTokenValue(amount, selectedToken.symbol)

    const notificationId = createNotification({
      message: `${sendTranslations.sending} ${formattedAmount}`,
      status: "pending",
    })

    const { address, chainId, symbol } = selectedToken
    return sendTx(signer.EVM, gasLimit, broadcastRequest, broadcastOptions)
      .then(({ txResponse, txReceipt }) => {
        captureEvent({
          type: AnalyticsEventTypes.SendSucceeded,
          chainId,
          symbol,
          tokenAddress: address,
          amount: Number(amount),
        })

        updateNotification({
          id: notificationId,
          message: `${sendTranslations.sendSuccess} ${formattedAmount}`,
          status: "success",
          autoClose: true,
        })
        const gasUsed = txReceipt && txReceipt.gasUsed * txReceipt.gasPrice
        const gas =
          gasUsed && selectedNativeToken
            ? formatUnits(gasUsed, selectedNativeToken.decimals)
            : NaN.toString()

        addPropagatingTx({
          hash: txResponse.hash,
          chainId: chainId,
          method: "Sent",
          from: signer.EVM.address,
          to: txResponse.to ?? "0x0",
          tokenAddress: address,
          tokenName: selectedToken.name,
          tokenSymbol: symbol,
          amount: amount,
          timestamp: new Date().getTime() / 1000,
          txDirection: TxDirection.OUTGOING,
          gas,
        })

        mutateBalances()
      })
      .catch((e) => {
        captureEvent({
          type: AnalyticsEventTypes.SendFailed,
          chainId,
          symbol,
          tokenAddress: address,
          amount: Number(amount),
        })

        const msg = `${sendTranslations.sendFailure} ${formattedAmount}`
        updateNotification({
          id: notificationId,
          message: msg,
          status: "error",
          autoClose: false,
        })

        if (e instanceof Error) {
          log.error(msg, e.message)
        }
        throw e
      })
  }, [
    isTransactionValid,
    amount,
    signer,
    selectedToken,
    broadcastRequest,
    broadcastOptions,
    gasLimit,
    createNotification,
    sendTranslations.sending,
    sendTranslations.sendSuccess,
    sendTranslations.sendFailure,
    captureEvent,
    updateNotification,
    mutateBalances,
    log,
  ])
}

type UseEstimateTypeAndFeesHook = SWRResponse<BroadcastOptions>
const useEstimateTypeAndFees = (
  chainId: number | undefined,
  options?: SWRConfiguration,
): UseEstimateTypeAndFeesHook =>
  useSWRImmutable(
    chainId ? [chainId, "estimateTypeAndFees"] : null,
    ([chainId]) => estimateTypeAndFees(chainId),
    {
      ...(options ?? {}),
      refreshInterval: 10000,
      keepPreviousData: true,
    },
  )
