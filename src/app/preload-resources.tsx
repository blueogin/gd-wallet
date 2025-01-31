import ReactDOM from "react-dom"

import { config } from "@/config"

export function PreloadResources() {
  const lifiUrl = config.lifiConfig.apiUrl

  // LiFI Preconnect
  ReactDOM.preconnect(lifiUrl)

  // Chains
  const lifiChainsUrl = `${lifiUrl}/chains`
  ReactDOM.preload(lifiChainsUrl, { as: "fetch", crossOrigin: "anonymous" })

  // RPCs
  Object.values(config.rpcUrls).forEach((rpcUrl) => {
    ReactDOM.preconnect(rpcUrl)
  })
  return null
}
