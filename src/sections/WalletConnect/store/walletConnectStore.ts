import WalletKit from "@reown/walletkit"
import { Core } from "@walletconnect/core"
import { SessionTypes } from "@walletconnect/types"
import { proxy, ref } from "valtio"

import { setupListeners } from "../requests/RequestHandler"
import { ISigner } from "@/login"
import { getUriFromStorage } from "@/utils/reownAppKitWrapper"

export const INITIALIZE_WALLET_CONNECT_KEY = "INITIALIZE_WALLET_CONNECT"

type WalletConnectState = {
  walletConnectInstance: WalletKit | "initializing" | undefined
  sessions: SessionTypes.Struct[]
  initializeWalletConnect: (signer: ISigner) => Promise<void>
  refreshSessions: () => void
}

const initializeWalletConnect = async (signer: ISigner) => {
  if (!walletConnectState.walletConnectInstance) {
    walletConnectState.walletConnectInstance = "initializing"
    if (typeof window !== "undefined") {
      sessionStorage.setItem(INITIALIZE_WALLET_CONNECT_KEY, "true")
    }
    const core = new Core({
      projectId: "91f756ebb71eb0e7db98788b4791bf51",
    })

    const wallet = await WalletKit.init({
      core,
      metadata: {
        name: "GoodWallet",
        description: "GoodWallet for WalletConnect",
        url: "https://goodwallet.xyz/",
        icons: [
          "https://static.debank.com/image/fuse_token/logo_url/0x495d133b938596c9984d462f007b676bdc57ecec/9c4d096f43ca141571deb30794e69b77.png",
        ],
      },
    })
    setupListeners(signer, wallet, refreshSessions)
    const wcUri = getUriFromStorage()

    if (wcUri) {
      wallet.pair({ uri: wcUri })
    }
    walletConnectState.walletConnectInstance = ref(wallet)
  }
  refreshSessions()
}

const refreshSessions = () => {
  if (
    walletConnectState.walletConnectInstance &&
    walletConnectState.walletConnectInstance !== "initializing"
  ) {
    walletConnectState.sessions = Object.values(
      walletConnectState.walletConnectInstance.getActiveSessions(),
    )
  }
}

export const walletConnectState = proxy<WalletConnectState>({
  walletConnectInstance: undefined,
  sessions: [],
  initializeWalletConnect,
  refreshSessions,
})
