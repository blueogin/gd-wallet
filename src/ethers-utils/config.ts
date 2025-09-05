import type { GasFeeOverrides, RpcUrls } from "./types"

export const rpcUrls: Partial<RpcUrls> = {}
export const gasOverrides: Partial<GasFeeOverrides> = {}

export const setCustomRpcUrls = (urls: Partial<RpcUrls>) => {
  if (Object.keys(rpcUrls).length !== 0) {
    throw new Error("RPC urls already configured.")
  }

  Object.assign(rpcUrls, urls)
}

export const setGasFeeOverrides = (overrides: Partial<GasFeeOverrides>) => {
  if (Object.keys(gasOverrides).length !== 0) {
    throw new Error("Gas overrides already configured.")
  }

  Object.assign(gasOverrides, overrides)
}
