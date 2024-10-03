"use client"

import { Route, executeRoute, getRoutes } from "@lifi/sdk"
import { formatUnits, parseUnits } from "ethers"
import { useCallback, useState } from "react"
import useSWRImmutable from "swr/immutable"
import { useSnapshot } from "valtio"
import { deepClone } from "valtio/utils"

import { swapState } from "../../swapStore"
import { RouteBox } from "../RouteBox/RouteBox"
import { ConfirmSwapDialog } from "../SwapDialog/ConfirmSwapDialog"
import { openSwapDialog } from "../SwapDialog/swapDialogStore"
import styles from "./RouteSlider.module.css"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { SecondaryButton } from "@/components/Form/Button/Button"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { sessionState } from "@/login/context/SessionContext/storage"
import { useTranslation } from "@/translations/hooks/useTranslation"
import {
  createNotification,
  updateNotification,
} from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

export default function RouteSlider() {
  const { captureEvent } = useAnalytics()
  const [selectedRoute, setSelectedRoute] = useState<Route>()

  const swapSnap = useSnapshot(swapState)
  const origin = swapSnap.origin
  const target = swapSnap.target
  const fromAmount = swapSnap.fromAmount

  const { locale, translations } = useTranslation()
  const gotoHome = useRouteTransition(`/${locale}`)
  const sessionSnap = useSnapshot(sessionState)
  const session = sessionSnap.session

  const { data, isValidating } = useSWRImmutable(
    origin &&
      target &&
      session &&
      fromAmount > 0 && [origin, target, session, fromAmount, "lifi/routes"],
    ([origin, target, session, fromAmount]) => {
      const parsedFromAmount = parseUnits(
        fromAmount.toString(),
        origin.decimals,
      )
      return getRoutes({
        fromAmount: parsedFromAmount.toString(),
        fromChainId: origin.chainId,
        fromTokenAddress: origin.address,
        toChainId: target.chainId,
        toTokenAddress: target.address,
        fromAddress: session.signer.EVM.address,
      })
    },
    {
      refreshInterval: 30000,
    },
  )

  const routes = data?.routes
  const handleReview = useCallback(async () => {
    if (!selectedRoute) return

    const dialogStatus = await openSwapDialog({
      title: "Review your transaction",
      acceptBtnText: "Swap",
      rejectBtnText: "Cancel",
      route: selectedRoute,
    })

    const formattedAmount = formatUnits(
      selectedRoute.fromAmount,
      selectedRoute.fromToken.decimals,
    )

    if (dialogStatus === "accepted") {
      const notifId = createNotification({
        status: "pending",
        message: `Swapping ${formattedAmount} ${selectedRoute.fromToken.symbol} to ${selectedRoute.toToken.symbol}`,
        autoClose: false,
      })
      //Clone the selected route to make structuredClone work by LIFI SDK
      executeRoute(deepClone(selectedRoute), {
        updateRouteHook(route) {
          const anyStepsFailed = route.steps.find(
            (step) => step.execution?.status === "FAILED",
          )
          const allStepsSucceeded = route.steps.every(
            (step) => step.execution?.status === "DONE",
          )

          if (allStepsSucceeded) {
            updateNotification({
              id: notifId,
              autoClose: true,
              message: `Swapped ${formattedAmount} ${selectedRoute.fromToken.symbol} to ${selectedRoute.toToken.symbol}`,
              status: "success",
            })
            captureEvent({
              type: AnalyticsEventTypes.SwapSucceeded,
              fromChainId: selectedRoute.fromChainId,
              toChainId: selectedRoute.toChainId,
              fromTokenSymbol: selectedRoute.fromToken.symbol,
              toTokenSymbol: selectedRoute.toToken.symbol,
              amount: formattedAmount,
            })
          } else if (anyStepsFailed) {
            updateNotification({
              id: notifId,
              autoClose: true,
              message: `Failed to swap ${formattedAmount} ${selectedRoute.fromToken.symbol} to ${selectedRoute.toToken.symbol}`,
              status: "error",
            })
            captureEvent({
              type: AnalyticsEventTypes.SwapFailed,
              fromChainId: selectedRoute.fromChainId,
              toChainId: selectedRoute.toChainId,
              fromTokenSymbol: selectedRoute.fromToken.symbol,
              toTokenSymbol: selectedRoute.toToken.symbol,
              amount: formattedAmount,
            })
          }
        },
        // executeInBackground: true,
      })
        .then(() => {
          gotoHome()
        })
        .catch((error) => {
          const errorMessage =
            error instanceof Error ? error.message : "An unknown error occurred"
          console.error("Failed to execute route", error)
          updateNotification({
            id: notifId,
            autoClose: true,
            message: `Failed to swap ${formattedAmount} ${selectedRoute.fromToken.symbol} to ${selectedRoute.toToken.symbol}`,
            status: "error",
          })
          openSwapDialog({
            title: "Error",
            acceptBtnText: "Ok",
            rejectBtnText: "Cancel",
            message: errorMessage,
          })
        })
    }
  }, [selectedRoute, gotoHome, captureEvent])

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

      <SecondaryButton disabled={!selectedRoute?.id} onClick={handleReview}>
        {translations.swap.routesReviewBtn}
      </SecondaryButton>
    </>
  )
}
