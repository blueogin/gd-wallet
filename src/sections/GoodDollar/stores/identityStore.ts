import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { configureContracts } from "@/gooddollar"
import { isWhitelisted } from "@/gooddollar/methods"
import { getWhitelistedOnChainOrDefault } from "@/gooddollar/methods/invite"
import { sessionState } from "@/login/context/SessionContext/storage"

const isLoadingState = {
  isLoading: true,
} as const

const isErrorState = {
  isLoading: false,
  isError: true,
} as const

type IdentityStore =
  | typeof isLoadingState
  | typeof isErrorState
  | {
      isLoading: false
      isError: false
      isWhitelisted: boolean
      whitelistedOnChainOrDefault: number
    }

configureContracts(config.g$claim.contracts)
export const identityStore = proxy<{ state: IdentityStore }>({
  state: isLoadingState,
})

export const refreshIdentityStore = async () => {
  identityStore.state = isLoadingState
  const evmAddress = sessionState.addresses?.get("EVM")
  if (!evmAddress) {
    identityStore.state = isErrorState
    return
  }
  const [isWL, WLOnChainOrDefault] = await Promise.all([
    isWhitelisted(CELO_CHAIN_ID, evmAddress),
    getWhitelistedOnChainOrDefault(CELO_CHAIN_ID, evmAddress),
  ])

  identityStore.state = {
    isLoading: false,
    isError: false,
    isWhitelisted: isWL,
    whitelistedOnChainOrDefault: WLOnChainOrDefault,
  }
}
subscribeKey(sessionState, "addresses", () => {
  refreshIdentityStore()
})
refreshIdentityStore()
