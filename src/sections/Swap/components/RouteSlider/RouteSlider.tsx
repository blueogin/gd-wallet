"use client"

import { Route, executeRoute, getRoutes } from "@lifi/sdk"
import { formatUnits, parseUnits } from "ethers"
import { useCallback, useState } from "react"
import useSWRImmutable from "swr/immutable"
import { useSnapshot } from "valtio"
import { deepClone } from "valtio/utils"

import { getPropagatingTxs } from "../../lifiUtils"
import { clearStore, swapState } from "../../swapStore"
import { RouteBox } from "../RouteBox/RouteBox"
import { ConfirmSwapDialog } from "../SwapDialog/ConfirmSwapDialog"
import { openSwapDialog } from "../SwapDialog/swapDialogStore"
import styles from "./RouteSlider.module.css"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { SecondaryButton } from "@/components/Form/Button/Button"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { config } from "@/config"
import { CELO, CELO_ADDRESS, ZERO_ADDRESS } from "@/ethers-utils"
import { addPropagatingTx } from "@/hooks/useLedger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { sessionState } from "@/login/context/SessionContext/storage"
import { useTranslation } from "@/translations/hooks/useTranslation"
import {
  createNotification,
  updateNotification,
} from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

//lifi doesn't allow the zero address for addressing CELO
const convertAddress = (chainId: number, tokenAddress: string) => {
  if (chainId === CELO && tokenAddress === ZERO_ADDRESS) {
    return CELO_ADDRESS
  }
  return tokenAddress
}

const supportedLifiTokens = config.lifiConfig.chainIds as ReadonlyArray<number>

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
  const { mutateBalances } = useTokenBalances(
    config,
    session?.signer.EVM.address,
  )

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
      if (
        !supportedLifiTokens.includes(origin.chainId) ||
        !supportedLifiTokens.includes(target.chainId) ||
        origin === target
      ) {
        return Promise.resolve({
          routes: [],
          unavailableRoutes: {
            filteredOut: [],
            failed: [],
          },
        })
      }
      return getRoutes({
        fromAmount: parsedFromAmount.toString(),
        fromChainId: origin.chainId,
        fromTokenAddress: convertAddress(origin.chainId, origin.address),
        toChainId: target.chainId,
        toTokenAddress: convertAddress(target.chainId, target.address),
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

    const { title, acceptBtnText, rejectBtnText } = translations.swap.swapDialog
    const dialogStatus = await openSwapDialog({
      title,
      acceptBtnText,
      rejectBtnText,
      route: selectedRoute,
    })

    const formattedAmount = formatUnits(
      selectedRoute.fromAmount,
      selectedRoute.fromToken.decimals,
    )

    if (dialogStatus !== "accepted") {
      return
    }

    clearStore()

    const { swapInitiated, swapSucceeded, swapFailed } =
      translations.swap.swapNotification

    const notifId = createNotification({
      status: "pending",
      message: swapInitiated(
        formattedAmount,
        selectedRoute.fromToken.symbol,
        selectedRoute.toToken.symbol,
      ),
      autoClose: false,
    })

    try {
      //Clone the selected route to make structuredClone work by LIFI SDK
      const routeExtendedPromise = executeRoute(deepClone(selectedRoute))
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
          message: swapSucceeded(
            formattedAmount,
            selectedRoute.fromToken.symbol,
            selectedRoute.toToken.symbol,
          ),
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
        mutateBalances()
      } else {
        throw new Error("Not all steps succeeded!")
      }
    } catch (error) {
      console.error("Error while executing route", selectedRoute.id, error)
      updateNotification({
        id: notifId,
        autoClose: true,
        message: swapFailed(
          formattedAmount,
          selectedRoute.fromToken.symbol,
          selectedRoute.toToken.symbol,
        ),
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
