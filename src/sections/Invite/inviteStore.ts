import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { configureContracts } from "@/gooddollar"
import {
  getBountyLevel,
  getInvitees,
  getPendingInvitees,
  getUser,
  getWhitelistedOnChainOrDefault,
} from "@/gooddollar/methods/invite"
import { sessionState } from "@/login/context/SessionContext/storage"

type InviteState = {
  invite:
    | {
        isLoading: false
        isError: false
        user: Awaited<ReturnType<typeof getUser>>
        invitees: Awaited<ReturnType<typeof getInvitees>>
        pendingInvitees: Awaited<ReturnType<typeof getPendingInvitees>>
        bountyLevel: Awaited<ReturnType<typeof getBountyLevel>>
        whiteListedOnChain: Awaited<
          ReturnType<typeof getWhitelistedOnChainOrDefault>
        >
      }
    | {
        isLoading: true
        isError: false
      }
    | {
        isLoading: false
        isError: true
        error: Error
      }
}

export const inviteState = proxy<InviteState>({
  invite: {
    isLoading: true,
    isError: false,
  },
})

const refreshInviteState = async (evmAddress: string | undefined) => {
  if (!evmAddress) {
    inviteState.invite = {
      isLoading: false,
      isError: true,
      error: new Error("No EVM address found"),
    }
    return
  }

  try {
    const userPromise = getUser(CELO_CHAIN_ID, evmAddress)
    const inviteesPromise = getInvitees(CELO_CHAIN_ID, evmAddress)
    const pendingInviteesPromise = getPendingInvitees(CELO_CHAIN_ID, evmAddress)
    const whiteListedOnChainPromise = getWhitelistedOnChainOrDefault(
      CELO_CHAIN_ID,
      evmAddress,
    )

    const user = await userPromise
    const bountyLevelPromise = getBountyLevel(CELO_CHAIN_ID, user.level)
    const [invitees, pendingInvitees, bountyLevel, whiteListedOnChain] =
      await Promise.all([
        inviteesPromise,
        pendingInviteesPromise,
        bountyLevelPromise,
        whiteListedOnChainPromise,
      ])
    inviteState.invite = {
      isLoading: false,
      isError: false,
      user,
      invitees,
      pendingInvitees,
      bountyLevel,
      whiteListedOnChain,
    }
  } catch (e) {
    const error = e instanceof Error ? e : new Error("An error occurred")
    inviteState.invite = {
      isLoading: false,
      isError: true,
      error,
    }
  }
}

configureContracts(config.g$claim.contracts)

subscribeKey(sessionState, "addresses", (addresses) => {
  //Set loading before doing async call
  inviteState.invite = {
    isLoading: true,
    isError: false,
  }
  refreshInviteState(addresses?.get("EVM"))
})
refreshInviteState(sessionState.addresses?.get("EVM"))
