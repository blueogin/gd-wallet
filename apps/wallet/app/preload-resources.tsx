import ReactDOM from "react-dom"

import { config } from "../config"
import { getPricesCacheParams } from "@/hooks/useTokenBalances/fetchers/prices"

export function PreloadResources() {
  const lifiUrl = config.lifiConfig.apiUrl ?? "https://li.quest/v1"

  // LiFI Preconnect
  ReactDOM.preconnect(lifiUrl)

  // Tokens
  const lifiChainsParam = encodeURIComponent(
    config.lifiConfig.chainIds.join(","),
  )
  const lifiTokensUrl = `${lifiUrl}/tokens?chains=${lifiChainsParam}`
  ReactDOM.preload(lifiTokensUrl, { as: "fetch", crossOrigin: "anonymous" })

  // Prices
  const lifiPricesExtraParams = new URLSearchParams(getPricesCacheParams())
  const lifiPricesUrl = `${lifiTokensUrl}&${lifiPricesExtraParams.toString()}`
  ReactDOM.preload(lifiPricesUrl.toString(), {
    as: "fetch",
    crossOrigin: "anonymous",
  })

  // RPCs
  Object.values(config.rpcUrls).forEach((rpcUrl) => {
    ReactDOM.preconnect(rpcUrl)
  })

  return null
}
