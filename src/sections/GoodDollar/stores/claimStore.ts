import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { GOODDOLLAR_NETS } from "../hooks/types"
import { config } from "@/config"
import { configureContracts, hasClaimed } from "@/gooddollar"
import { sessionState } from "@/login/context/SessionContext/storage"

const isLoadingState = {
  isLoading: true,
} as const

const isErrorState = {
  isLoading: false,
  isError: true,
} as const

const hasClaimedState = {
  isLoading: false,
  isError: false,
  hasClaimed: true,
} as const

const hasNotClaimedState = {
  isLoading: false,
  isError: false,
  hasClaimed: false,
} as const

export type ClaimUBIStore =
  | typeof isLoadingState
  | typeof isErrorState
  | typeof hasClaimedState
  | typeof hasNotClaimedState

configureContracts(config.g$claim.contracts)
export const claimUBIStore = proxy<{ state: ClaimUBIStore }>({
  state: isLoadingState,
})

export const refreshClaimUbiStore = async () => {
  try {
    const evmAddress = sessionState.addresses?.get("EVM")
    if (!evmAddress) {
      console.warn("claimStore", "No EVM address found")
      claimUBIStore.state = isErrorState
      return
    }
    for (const chainId of GOODDOLLAR_NETS) {
      const claimed = await hasClaimed(chainId, evmAddress)
      if (!claimed) {
        claimUBIStore.state = hasNotClaimedState
        return
      }
    }
    claimUBIStore.state = hasClaimedState
  } catch (e) {
    console.error("claimStore", "Error fetching claim status", e)
    claimUBIStore.state = isErrorState
  }
}

subscribeKey(sessionState, "addresses", () => {
  refreshClaimUbiStore()
})

refreshClaimUbiStore()
setInterval(
  () => {
    refreshClaimUbiStore()
  },
  1000 * 60 * 5,
) // every 5 minutes
