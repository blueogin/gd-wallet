// LiFi SDK will be dynamically imported to reduce initial bundle size
import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"
import { createWalletClient, http } from "viem"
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

import { SolanaWallet } from "./adapters/solanaWalletAdapter"
import { getViemAccount } from "./adapters/viemWalletAdapter"
import { config } from "@/config"
import { sessionState } from "@/login/context/SessionContext/storage"
import { ISigner } from "@/login/types"

type LifiState =
  | {
      isInitialized: true
      error: null
    }
  | {
      isInitialized: false
      error: null | string
    }

export const lifiState = proxy<LifiState>({
  isInitialized: false,
  error: null,
})

const chains = [celo, mainnet, fuse, polygon, bsc, optimism, base, xdc]
const initializeLifi = async (signer: ISigner | undefined) => {
  if (!signer) {
    lifiState.isInitialized = false
    lifiState.error = null
    return
  }
  try {
    // Dynamically import LiFi SDK to reduce initial bundle size
    const { EVM, Solana, createConfig } = await import("@lifi/sdk")

    const account = getViemAccount(signer.EVM)
    const client = createWalletClient({
      account,
      chain: mainnet,
      transport: http(config.rpcUrls[mainnet.id]),
    })
    const solanaAdapter = new SolanaWallet(signer.SOLANA)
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
        Solana({
          getWalletAdapter: async () => solanaAdapter,
        }),
      ],
    })
    lifiState.isInitialized = true
    lifiState.error = null
  } catch (error) {
    lifiState.isInitialized = false
    lifiState.error = error instanceof Error ? error.message : "Unknown error"
    return
  }
}

initializeLifi(sessionState.session?.signer)
subscribeKey(sessionState, "session", (session) =>
  initializeLifi(session?.signer),
)
