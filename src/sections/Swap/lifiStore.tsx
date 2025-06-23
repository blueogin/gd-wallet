import { EVM, createConfig } from "@lifi/sdk"
import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"
import { type Account, createWalletClient, http } from "viem"
import {
  base,
  bsc,
  celo,
  fuse,
  mainnet,
  optimism,
  polygon,
  xdc,
} from "viem/chains"

import { viemState } from "./viemStore"
import { config } from "@/config"

type LifiState = {
  initializedForAddress: string | undefined
}

export const lifiState = proxy<LifiState>({
  initializedForAddress: undefined,
})

const chains = [celo, mainnet, fuse, polygon, bsc, optimism, base, xdc]
const initializeLifi = async (account: Account) => {
  if (account.address === lifiState.initializedForAddress) {
    return
  }
  const client = createWalletClient({
    account,
    chain: mainnet,
    transport: http(config.rpcUrls[mainnet.id]),
  })
  createConfig({
    apiUrl: config.lifiConfig.apiUrl,
    integrator: "goodwallet",
    providers: [
      EVM({
        getWalletClient: async () => client,
        switchChain: async (chainId) =>
          createWalletClient({
            account,
            chain: chains.find((chain) => chain.id == chainId),
            transport: http(config.rpcUrls[chainId]),
          }),
      }),
    ],
  })
  lifiState.initializedForAddress = account.address
}

if (viemState.account) {
  initializeLifi(viemState.account)
}
subscribeKey(viemState, "account", (account) => {
  if (account) {
    initializeLifi(account)
  }
})
