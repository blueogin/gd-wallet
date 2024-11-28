import ReactDOM from "react-dom"

import { config } from "@/config"

export function PreloadResources() {
  const lifiUrl = config.lifiConfig.apiUrl

  // LiFI Preconnect
  ReactDOM.preconnect(lifiUrl)

  // Tokens
  const lifiChainsParam = encodeURIComponent(
    config.lifiConfig.chainIds.join(","),
  )
  const lifiTokensUrl = `${lifiUrl}/tokens?chains=${lifiChainsParam}`
  ReactDOM.preload(lifiTokensUrl, { as: "fetch", crossOrigin: "anonymous" })

  // RPCs
  Object.values(config.rpcUrls).forEach((rpcUrl) => {
    ReactDOM.preconnect(rpcUrl)
  })

  return null
}
