// LiFi SDK will be dynamically imported to reduce initial bundle size

import type { Config, CreateConnectorFn } from "@bigmi/client"
import {
  createConfig as createConfigBigmi,
  getConnectorClient,
} from "@bigmi/client"
import { bitcoin, createClient, http as HttpBigmi } from "@bigmi/core"
import { type SDKProvider as LifiProvider, UTXO } from "@lifi/sdk"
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

import { config } from "@/config"
import { sessionState } from "@/login/context/SessionContext/storage"
import type { ISigner } from "@/login/types"

import { bitcoinAdapter } from "./adapters/bitcoinWalletAdapter"
import { SolanaWallet } from "./adapters/solanaWalletAdapter"
import { getViemAccount } from "./adapters/viemWalletAdapter"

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

    const providers: LifiProvider[] = [
      EVM({
        getWalletClient: async () => client,
        switchChain: async (chainId) =>
          createWalletClient({
            account,
            chain: chains.find((chain) => chain.id == chainId),
            transport: http(config.rpcUrls[chainId]),
          }),
      }),
    ]
    if (signer.SOLANA) {
      const solanaAdapter = new SolanaWallet(signer.SOLANA)
      providers.push(
        Solana({
          getWalletAdapter: async () => solanaAdapter,
        }),
      )
    }
    if (signer.BTC) {
      const connectors: CreateConnectorFn[] = [bitcoinAdapter(signer.BTC)]
      const bigmiConfig = createConfigBigmi({
        chains: [bitcoin],
        connectors,
        ssr: true,
        client({ chain }) {
          return createClient({
            chain,
            transport: HttpBigmi(),
          })
        },
      }) as Config

      const connector = bigmiConfig.connectors[0]
      if (connector) {
        try {
          await connector.connect()
        } catch (error) {
          console.error("Failed to connect Bitcoin connector:", error)
        }
      }

      providers.push(
        UTXO({
          async getWalletClient() {
            return getConnectorClient(bigmiConfig)
          },
        }),
      )
    }

    createConfig({
      apiUrl: config.lifiConfig.apiUrl,
      integrator: "goodwallet",
      providers,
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
