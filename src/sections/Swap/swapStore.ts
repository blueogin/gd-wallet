import { Route, Token, getRoutes } from "@lifi/sdk"
import { parseUnits } from "ethers"
import { proxy, subscribe } from "valtio"

import { sessionState } from "@/login/context/SessionContext/storage"

type SwapState = {
  origin: Token | undefined
  target: Token | undefined
  fromAmount: number
}

export const swapState = proxy<SwapState>({
  origin: undefined,
  target: undefined,
  fromAmount: 0,
})

export const updateOriginToken = (from: Token | undefined) => {
  swapState.origin = from
  swapState.fromAmount = 0
}

export const updateTargetToken = (to: Token | undefined) => {
  swapState.target = to
}

export const updateSwapAmount = (amount: number) => {
  swapState.fromAmount = amount
}

type RouteState = {
  routes: Route[] | undefined
  isLoading: boolean
}

export const routesState = proxy<RouteState>({
  routes: undefined,
  isLoading: false,
})

const composedState = proxy({
  swapState,
  sessionState,
})

let unsubscribe: NodeJS.Timeout | undefined = undefined
subscribe(composedState, () => {
  const { swapState, sessionState } = composedState
  const { origin, target, fromAmount } = swapState
  const { session } = sessionState
  if (origin && target && session) {
    if (unsubscribe) {
      clearTimeout(unsubscribe)
    }
    routesState.isLoading = true
    routesState.routes = undefined

    unsubscribe = setTimeout(async () => {
      if (fromAmount > 0 && origin !== target) {
        const parsedFromAmount = parseUnits(
          fromAmount.toString(),
          origin.decimals,
        )
        const routesResponse = await getRoutes({
          fromAmount: parsedFromAmount.toString(),
          fromChainId: origin.chainId,
          fromTokenAddress: origin.address,
          toChainId: target.chainId,
          toTokenAddress: target.address,
          fromAddress: session.signer.EVM.address,
        })
        routesState.routes = routesResponse.routes
      }
      routesState.isLoading = false
    }, 500)
  }
})
