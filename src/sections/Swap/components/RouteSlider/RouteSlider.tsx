"use client"

import { Route, executeRoute, getRoutes } from "@lifi/sdk"
import { type FeeData, formatUnits, parseUnits } from "ethers"
import { useCallback, useEffect, useMemo, useState } from "react"
import useSWRImmutable from "swr/immutable"
import { useSnapshot } from "valtio"

import { getPropagatingTxs } from "../../lifiUtils"
import { clearStore, swapState } from "../../swapStore"
import { OutOfGasWarn } from "../OutOfGasWarn/OutOfGasWarn"
import { RouteBox } from "../RouteBox/RouteBox"
import { ConfirmSwapDialog } from "../SwapDialog/ConfirmSwapDialog"
import { openSwapDialog } from "../SwapDialog/swapDialogStore"
import styles from "./RouteSlider.module.css"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { BITCOIN_CHAIN_ID, CELO_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { SecondaryButton } from "@/components/Form/Button/Button"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import {
  BITCOIN_NATIVE_ADDRESS,
  CELO_ADDRESS,
  ZERO_ADDRESS,
  getProvider,
  isNativeToken,
} from "@/ethers-utils"
import { addPropagatingTx } from "@/hooks/useLedger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { sessionState } from "@/login/context/SessionContext/storage"
import { lifiChainsStore } from "@/stores/lifiChainsStore"
import { useTranslation } from "@/translations/hooks/useTranslation"
import {
  createNotification,
  updateNotification,
} from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

//lifi doesn't allow the zero address for addressing CELO
const convertAddress = (chainId: number, tokenAddress: string) => {
  if (chainId === CELO_CHAIN_ID && tokenAddress === ZERO_ADDRESS) {
    return CELO_ADDRESS
  }

  if (chainId === BITCOIN_CHAIN_ID && tokenAddress === BITCOIN_NATIVE_ADDRESS) {
    return "bitcoin"
  }

  return tokenAddress
}

export default function RouteSlider() {
  const { captureEvent } = useAnalytics()
  const [selectedRoute, setSelectedRoute] = useState<Route>()

  const swapSnap = useSnapshot(swapState)
  const origin = swapSnap.origin
  const target = swapSnap.target
  const fromAmount = swapSnap.fromAmount

  const { locale, translations } = useTranslation()
  const gotoHome = useRouteTransition(`/${locale}`)
  const addresses = useSnapshot(sessionState).addresses
  const {
    mutateBalancesForChain: mutateBalances,
    balances,
    tokens,
  } = useTokenBalances()

  const {
    data: routes,
    isValidating,
    error,
  } = useSWRImmutable(
    origin &&
      target &&
      addresses && [origin, target, addresses, fromAmount, "lifi/routes"],
    async ([origin, target, addresses, fromAmount]) => {
      if (origin === target) {
        throw new Error(translations.swap.errors.originEqualsTarget)
      }
      if (isNaN(fromAmount) || fromAmount <= 0) {
        throw new Error(translations.swap.errors.invalidAmount)
      }

      // Get chain data from lifiChainsStore
      const supportedChains = await lifiChainsStore.chainsIds

      // Check if origin and target chains are supported
      if (!supportedChains.includes(origin.chainId)) {
        throw new Error(translations.swap.errors.originChainNotSupported)
      }
      if (!supportedChains.includes(target.chainId)) {
        throw new Error(translations.swap.errors.targetChainNotSupported)
      }

      const originChain = AVAILABLE_CHAINS.get(origin.chainId)
      const fromAddress = originChain && addresses.get(originChain.family)
      if (!fromAddress || originChain.family === "BTC") {
        throw new Error(translations.swap.errors.originChainNotSupported)
      }

      const targetChain = AVAILABLE_CHAINS.get(target.chainId)
      const toAddress = targetChain && addresses.get(targetChain.family)
      if (!toAddress) {
        throw new Error(translations.swap.errors.targetChainNotSupported)
      }

      // TODO : Can not swap from Solana to other chains currently
      if (originChain.family === "SOLANA" && targetChain.family !== "SOLANA") {
        throw new Error(translations.swap.errors.targetChainNotSupported)
      }

      const amountWei = parseUnits(fromAmount.toString(), origin.decimals)
      try {
        const { routes } = await getRoutes({
          fromAmount: amountWei.toString(),
          fromChainId: origin.chainId,
          fromTokenAddress: convertAddress(origin.chainId, origin.address),
          toChainId: target.chainId,
          toTokenAddress: convertAddress(target.chainId, target.address),
          fromAddress,
          toAddress,
          //TODO : We need to be able to persist, monitor and control the ongoing zaps before enabling these
          options: {
            allowDestinationCall: false,
            allowSwitchChain: false,
          },
        })
        //LiFi sometimes returns routes with 0 gasCost (represented by the GasCostUSD field) - causing the user to believe it's possible to swap
        return routes.filter(
          (route) => route.gasCostUSD && parseFloat(route.gasCostUSD) > 0,
        )
      } catch {
        // If there is an error, return an empty array to fallow the UI to show the error message
        return []
      }
    },
    {
      refreshInterval: 120000,
      refreshWhenHidden: false,
      keepPreviousData: false,
    },
  )

  useEffect(() => {
    if (isValidating) {
      return
    }

    // Check if the previously selected route is in the new routes
    const foundExistingRoute = routes?.find(
      (route) => route.id === selectedRoute?.id,
    )
    if (foundExistingRoute) {
      return
    }

    // Set the first route as the default selected
    setSelectedRoute(routes?.[0])
  }, [isValidating, routes, selectedRoute])

  const { data: feeData } = useSWRImmutable(
    selectedRoute && [selectedRoute.fromChainId, "getFeeData"],
    ([chainId]) => getProvider(chainId).getFeeData(),
    {
      refreshInterval: 30000,
      refreshWhenHidden: false,
    },
  )

  const calculateRequiredGasPerChain = (feeData: FeeData, route: Route) => {
    const requiredGasPerChainId = new Map<number, bigint>()

    for (const step of route.steps) {
      step.estimate.gasCosts?.forEach((gasCost) => {
        const chainId = gasCost.token.chainId
        const gasPrice =
          feeData.maxFeePerGas ?? feeData.gasPrice ?? BigInt(gasCost.price)

        const gasForChain = requiredGasPerChainId.get(chainId) || BigInt(0)
        const newGasForChain = gasForChain + BigInt(gasCost.limit) * gasPrice
        requiredGasPerChainId.set(chainId, newGasForChain)
      })
      step.estimate.feeCosts?.forEach((feeCost) => {
        const chainId = feeCost.token.chainId

        const gasForChain = requiredGasPerChainId.get(chainId) || BigInt(0)
        const newGasForChain = gasForChain + BigInt(feeCost.amount)
        requiredGasPerChainId.set(chainId, newGasForChain)
      })
    }
    return requiredGasPerChainId
  }

  const requiredGasForSelectedRoute = useMemo(() => {
    if (!selectedRoute || !feeData) {
      return new Map<number, bigint>()
    }
    return calculateRequiredGasPerChain(feeData, selectedRoute)
  }, [feeData, selectedRoute])

  const hasSufficientGasForSelectedRoute = useMemo(() => {
    if (!selectedRoute) {
      return true
    }
    for (const [chainId, requiredGas] of requiredGasForSelectedRoute) {
      const nativeBalance = balances?.byChain.getNativeBy({ chainId })
      const nativeToken = tokens?.getNativeBy({ chainId })
      if (nativeBalance && nativeToken) {
        const nativeBalanceInWei = parseUnits(
          nativeBalance.amount,
          nativeToken.decimals,
        )

        let requiredAmountForSwap = BigInt(0)
        if (
          selectedRoute?.fromToken.chainId === chainId &&
          isNativeToken(selectedRoute.fromToken.address)
        ) {
          requiredAmountForSwap = BigInt(selectedRoute.fromAmount)
        }
        if (requiredGas + requiredAmountForSwap > nativeBalanceInWei) {
          return false
        }
      } else {
        return false
      }
    }
    return true
  }, [requiredGasForSelectedRoute, tokens, balances, selectedRoute])

  const handleReview = useCallback(async () => {
    if (!selectedRoute) return

    const { title, acceptBtnText, rejectBtnText } = translations.swap.swapDialog
    const dialogStatus = await openSwapDialog({
      title,
      acceptBtnText,
      rejectBtnText,
      route: selectedRoute,
    })

    const formattedAmount = formatValue(
      formatUnits(selectedRoute.fromAmount, selectedRoute.fromToken.decimals),
      {
        precision: 5,
        useLargeNumberFormat: true,
        symbol: selectedRoute.fromToken.symbol,
      },
    )

    if (dialogStatus !== "accepted") {
      return
    }

    clearStore()

    const { swapInitiated, swapSucceeded, swapFailed } =
      translations.swap.swapNotification

    const notifId = createNotification({
      status: "pending",
      message: swapInitiated(formattedAmount, selectedRoute.toToken.symbol),
      autoClose: false,
    })

    try {
      const routeExtendedPromise = executeRoute(selectedRoute, {
        acceptExchangeRateUpdateHook: async ({
          toToken,
          oldToAmount,
          newToAmount,
        }) => {
          const oldAmount = parseUnits(oldToAmount, toToken.decimals)
          const newAmount = parseUnits(newToAmount, toToken.decimals)
          const newAmountThreshold = (oldAmount * BigInt(100)) / BigInt(105)
          console.log(
            "Accept exchange rate update hook",
            toToken,
            oldAmount,
            newAmount,
            newAmountThreshold,
          )
          return newAmount >= newAmountThreshold
        },
      })
      gotoHome()

      const routeExtended = await routeExtendedPromise
      const allStepsSucceeded = routeExtended.steps.every(
        (step) => step.execution?.status === "DONE",
      )

      if (allStepsSucceeded) {
        const propagatingTxs = getPropagatingTxs(routeExtended)
        for (const tx of propagatingTxs) {
          addPropagatingTx(tx)
        }

        updateNotification({
          id: notifId,
          autoClose: true,
          message: swapSucceeded(formattedAmount, selectedRoute.toToken.symbol),
          status: "success",
        })
        captureEvent({
          type: AnalyticsEventTypes.SwapSucceeded,
          fromChainId: selectedRoute.fromChainId,
          toChainId: selectedRoute.toChainId,
          fromTokenSymbol: selectedRoute.fromToken.symbol,
          toTokenSymbol: selectedRoute.toToken.symbol,
          amount: formattedAmount,
          usdAmount: Number(selectedRoute.fromAmountUSD),
        })
        mutateBalances(selectedRoute.fromChainId)
        mutateBalances(selectedRoute.toChainId)
      } else {
        throw new Error("Not all steps succeeded!")
      }
    } catch (error) {
      console.error("Error while executing route", selectedRoute.id, error)
      updateNotification({
        id: notifId,
        autoClose: true,
        message: swapFailed(formattedAmount, selectedRoute.toToken.symbol),
        status: "error",
      })
      captureEvent({
        type: AnalyticsEventTypes.SwapFailed,
        fromChainId: selectedRoute.fromChainId,
        toChainId: selectedRoute.toChainId,
        fromTokenSymbol: selectedRoute.fromToken.symbol,
        toTokenSymbol: selectedRoute.toToken.symbol,
        amount: formattedAmount,
        reason: error instanceof Error ? error.message : "unknown",
      })
    }
  }, [selectedRoute, translations, gotoHome, captureEvent, mutateBalances])

  return (
    <>
      <ConfirmSwapDialog />
      {routes === undefined ? null : (
        <div className={styles.routeSliderHeader}>
          <Typography style="14-600" align="left">
            {isValidating
              ? translations.swap.routesSearchingTag
              : routes.length > 0
                ? translations.swap.routesSelectRouteTag
                : translations.swap.routesNoRoutesTag}
          </Typography>
        </div>
      )}
      {error instanceof Error ? (
        <Typography style="14-600" align="center" color="--color-red">
          {error.message}
        </Typography>
      ) : null}
      {isValidating ? <LoadingSpinner /> : null}
      {routes && routes.length > 0 ? (
        <div className={styles.routeSlider}>
          {routes.map((route) => (
            <RouteBox
              key={route.id}
              route={route}
              routeSelected={selectedRoute?.id === route.id}
              setSelectedRoute={setSelectedRoute}
            />
          ))}
        </div>
      ) : null}
      {!hasSufficientGasForSelectedRoute ? (
        <OutOfGasWarn
          requiredGasForSelectedRoute={requiredGasForSelectedRoute}
        />
      ) : null}
       
      <SecondaryButton
        disabled={
          isValidating ||
          !selectedRoute?.id ||
          !hasSufficientGasForSelectedRoute
        }
        onClick={handleReview}
      >
        {translations.swap.routesReviewBtn}
      </SecondaryButton>
    </>
  )
}
