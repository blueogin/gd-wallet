import { assign, isEmpty } from "lodash"

import logger, { es6Name } from "logger"

import { GasFeeOverrides, RpcUrls } from "./types"

const log = logger.child({ from: es6Name(import.meta.url) })

export const rpcUrls: Partial<RpcUrls> = {}
export const gasOverrides: Partial<GasFeeOverrides> = {}

export const setCustomRpcUrls = (urls: Partial<RpcUrls>) => {
  log.info("setCustomRpcUrls", urls)

  if (!isEmpty(rpcUrls)) {
    throw new Error("RPC urls already configured.")
  }

  assign(rpcUrls, urls)
}

export const setGasFeeOverrides = (overrides: Partial<GasFeeOverrides>) => {
  log.info("setGasFeeOverrides", overrides)

  if (!isEmpty(gasOverrides)) {
    throw new Error("Gas overrides already configured.")
  }

  assign(gasOverrides, overrides)
}
