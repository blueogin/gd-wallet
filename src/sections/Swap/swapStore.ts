import { Token } from "@lifi/sdk"
import { proxy } from "valtio"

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
