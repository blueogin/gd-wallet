import { assign, isEmpty } from "lodash"

import { GasFeeOverrides, RpcUrls } from "./types"

export const rpcUrls: Partial<RpcUrls> = {}
export const gasOverrides: Partial<GasFeeOverrides> = {}

export const setCustomRpcUrls = (urls: Partial<RpcUrls>) => {
  if (!isEmpty(rpcUrls)) {
    throw new Error("RPC urls already configured.")
  }

  assign(rpcUrls, urls)
}

export const setGasFeeOverrides = (overrides: Partial<GasFeeOverrides>) => {
  if (!isEmpty(gasOverrides)) {
    throw new Error("Gas overrides already configured.")
  }

  assign(gasOverrides, overrides)
}
