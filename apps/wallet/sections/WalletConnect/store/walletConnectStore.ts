import { Core } from "@walletconnect/core"
import { SessionTypes } from "@walletconnect/types"
import Web3Wallet from "@walletconnect/web3wallet"
import { proxy, ref } from "valtio"

import { EVMSigner } from "ethers-utils"

import { setupListeners } from "../requests/RequestHandler"

export const INITIALIZE_WALLET_CONNECT_KEY = "INITIALIZE_WALLET_CONNECT"

type WalletConnectState = {
  walletConnectInstance: Web3Wallet | "initializing" | undefined
  sessions: SessionTypes.Struct[]
  initializeWalletConnect: (signer: EVMSigner) => Promise<void>
  refreshSessions: () => void
}

const initializeWalletConnect = async (signer: EVMSigner) => {
  if (!walletConnectState.walletConnectInstance) {
    walletConnectState.walletConnectInstance = "initializing"
    if (typeof window !== "undefined") {
      sessionStorage.setItem(INITIALIZE_WALLET_CONNECT_KEY, "true")
    }
    const core = new Core({
      projectId: "8cdcbe30f690bae63dfc6f374596be33",
    })

    const wallet = await Web3Wallet.init({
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
