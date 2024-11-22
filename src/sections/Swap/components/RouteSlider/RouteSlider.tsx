"use client"

import { Route, executeRoute, getGasRecommendation, getRoutes } from "@lifi/sdk"
import { formatUnits, parseUnits } from "ethers"
import { useCallback, useEffect, useState } from "react"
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
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { CELO, CELO_ADDRESS, ZERO_ADDRESS, getChainName } from "@/ethers-utils"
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
  const { mutateBalances, balances, tokens } = useTokenBalances(
    config,
    session?.signer.EVM.address,
  )

  const { data, isValidating, error } = useSWRImmutable(
    origin &&
      target &&
      session && [origin, target, session, fromAmount, "lifi/routes"],
    async ([origin, target, session, fromAmount]) => {
      if (origin === target) {
        throw new Error(translations.swap.errors.originEqualsTarget)
      }
      if (isNaN(fromAmount) || fromAmount <= 0) {
        throw new Error(translations.swap.errors.invalidAmount)
      }
      if (!supportedLifiTokens.includes(origin.chainId)) {
        throw new Error(translations.swap.errors.originChainNotSupported)
      }
      if (!supportedLifiTokens.includes(target.chainId)) {
        throw new Error(translations.swap.errors.targetChainNotSupported)
      }

      const gasRecommendation = await getGasRecommendation({
        chainId: origin.chainId,
        fromChain: origin.chainId,
        fromToken: convertAddress(origin.chainId, origin.address),
      })
      let adjustedFromAmount = parseUnits(
        fromAmount.toString(),
        origin.decimals,
      )
      if (gasRecommendation.recommended) {
        const nativeToken = tokens?.getNativeBy({ chainId: origin.chainId })
        if (!nativeToken) {
          throw new Error("Native token not found")
        }
        const requiredForGas = BigInt(gasRecommendation.recommended.amount)
        const formattedGas = formatValue(
          formatUnits(
            requiredForGas,
            gasRecommendation.recommended.token.decimals,
          ),
          {
            precision: 5,
            useLargeNumberFormat: true,
            symbol: nativeToken.symbol,
          },
        )

        if (origin.address === ZERO_ADDRESS) {
          adjustedFromAmount -= requiredForGas
          if (adjustedFromAmount <= 0) {
            throw new Error(
              translations.swap.errors.insufficientBalanceForGas(
                getChainName(origin.chainId),
                formattedGas,
              ),
            )
          }
        } else {
          const nativeBalance = balances?.byChain.getNativeBy({
            chainId: origin.chainId,
          })?.amount
          if (!nativeBalance) {
            throw new Error(
              translations.swap.errors.insufficientBalanceForGas(
                getChainName(origin.chainId),
                formattedGas,
              ),
            )
          }
          const nativeBalanceWei = parseUnits(
            nativeBalance,
            nativeToken?.decimals,
          )
          if (nativeBalanceWei < requiredForGas) {
            throw new Error(
              translations.swap.errors.insufficientBalanceForGas(
                getChainName(origin.chainId),
                formattedGas,
              ),
            )
          }
        }
      }
      return getRoutes({
        fromAmount: adjustedFromAmount.toString(),
        fromChainId: origin.chainId,
        fromTokenAddress: convertAddress(origin.chainId, origin.address),
        toChainId: target.chainId,
        toTokenAddress: convertAddress(target.chainId, target.address),
        fromAddress: session.signer.EVM.address,
        options: {
          allowDestinationCall: false,
          allowSwitchChain: false,
        },
      })
    },
    {
      refreshInterval: 120000,
      refreshWhenHidden: false,
      keepPreviousData: false,
    },
  )
  const routes = data?.routes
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

      <SecondaryButton
        disabled={isValidating || !selectedRoute?.id}
        onClick={handleReview}
      >
        {translations.swap.routesReviewBtn}
      </SecondaryButton>
    </>
  )
}
