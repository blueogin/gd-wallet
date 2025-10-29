"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { LiFiStep, Route } from "@lifi/sdk"
import { formatUnits, parseUnits } from "ethers"
import useSWRImmutable from "swr/immutable"
import { useSnapshot } from "valtio"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { SecondaryButton } from "@/components/Form/Button/Button"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import { CELO_ADDRESS, isNativeToken, ZERO_ADDRESS } from "@/ethers-utils"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { sessionState } from "@/login/context/SessionContext/storage"
import { lifiChainsStore } from "@/stores/lifiChainsStore"
import { activityHistoryStore } from "@/stores/transactionHistoryStore"
import { useTranslation } from "@/translations/hooks/useTranslation"
import {
  createNotification,
  updateNotification,
} from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

import { getPropagatingTxs } from "../../lifiUtils"
import { clearStore, swapState } from "../../swapStore"
import { OutOfGasWarn } from "../OutOfGasWarn/OutOfGasWarn"
import { RouteBox } from "../RouteBox/RouteBox"
import { ConfirmSwapDialog } from "../SwapDialog/ConfirmSwapDialog"
import { openSwapDialog } from "../SwapDialog/swapDialogStore"
import styles from "./RouteSlider.module.css"

const GAS_LIMIT_MULTIPLIER = BigInt(2) // to account for gas estimation inaccuracies from LiFi

const calculateRequiredGasPerChain = (route: Route) => {
  const requiredGasPerChainId = new Map<number, bigint>()

  for (const step of route.steps) {
    step.estimate.gasCosts?.forEach((gasCost) => {
      const chainId = gasCost.token.chainId
      const gasForChain = requiredGasPerChainId.get(chainId) || BigInt(0)

      //LiFi reports inconsistent numbers for their gas, use the largest approach :
      const gasAmountAlt1 = BigInt(gasCost.amount)
      const gasAmountAlt2 =
        BigInt(gasCost.limit) * GAS_LIMIT_MULTIPLIER * BigInt(gasCost.price)
      const newGasForChain =
        gasForChain +
        (gasAmountAlt1 < gasAmountAlt2 ? gasAmountAlt2 : gasAmountAlt1)
      requiredGasPerChainId.set(chainId, newGasForChain)
    })
    step.estimate.feeCosts?.forEach((feeCost) => {
      if (feeCost.included) {
        return
      }

      const chainId = feeCost.token.chainId
      const gasForChain = requiredGasPerChainId.get(chainId) || BigInt(0)
      const newGasForChain = gasForChain + BigInt(feeCost.amount)
      requiredGasPerChainId.set(chainId, newGasForChain)
    })
  }
  return requiredGasPerChainId
}

//lifi doesn't allow the zero address for addressing CELO
const convertAddress = (chainId: number, tokenAddress: string) => {
  if (chainId === CELO_CHAIN_ID && tokenAddress === ZERO_ADDRESS) {
    return CELO_ADDRESS
  }
  return tokenAddress
}

//LiFi sometimes returns routes with 0 gasCost (represented by the GasCostUSD field) - causing the user to believe it's possible to swap
const gasPredicate = (route: Route) =>
  route.gasCostUSD ? parseFloat(route.gasCostUSD) > 0 : false
//Also we don't support paying gas non-native tokens
const gasTokenPredicate = (step: LiFiStep) =>
  step.estimate.gasCosts?.every((gasCost) =>
    isNativeToken(gasCost.token.address),
  ) ?? false
//As well as paying fees (if not) with non-native tokens
const feeTokenPredicate = (step: LiFiStep) =>
  step.estimate.feeCosts?.every(
    (feeCost) => feeCost.included || isNativeToken(feeCost.token.address),
  ) ?? true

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
  const { addPropagatingTx } = useSnapshot(activityHistoryStore)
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
      if (fromAmount <= 0) {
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
      if (!fromAddress || originChain.family === "DOGE") {
        throw new Error(translations.swap.errors.originChainNotSupported)
      }

      const targetChain = AVAILABLE_CHAINS.get(target.chainId)
      const toAddress = targetChain && addresses.get(targetChain.family)
      if (!toAddress) {
        throw new Error(translations.swap.errors.targetChainNotSupported)
      }

      try {
        const { getRoutes } = await import("@lifi/sdk")
        const { routes } = await getRoutes({
          fromAmount: fromAmount.toString(),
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

        return routes.filter(
          (route) =>
            gasPredicate(route) &&
            route.steps.every(
              (step) => gasTokenPredicate(step) && feeTokenPredicate(step),
            ),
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

  const requiredGasForSelectedRoute = useMemo(() => {
    if (!selectedRoute) {
      return new Map<number, bigint>()
    }
    return calculateRequiredGasPerChain(selectedRoute)
  }, [selectedRoute])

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
      const { executeRoute } = await import("@lifi/sdk")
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
        reason:
          error instanceof Error
            ? `${error.name} : ${error.message} `
            : String(error),
      })
    }
  }, [
    selectedRoute,
    translations,
    gotoHome,
    captureEvent,
    mutateBalances,
    addPropagatingTx,
  ])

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
