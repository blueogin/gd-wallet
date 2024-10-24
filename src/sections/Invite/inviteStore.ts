import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { config } from "@/config"
import { CELO } from "@/ethers-utils"
import { configureContracts } from "@/gooddollar"
import {
  getBountyLevel,
  getInvitees,
  getPendingInvitees,
  getUser,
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
    const userPromise = getUser(CELO, evmAddress)
    const inviteesPromise = getInvitees(CELO, evmAddress)
    const pendingInviteesPromise = getPendingInvitees(CELO, evmAddress)

    const user = await userPromise
    const bountyLevelPromise = getBountyLevel(CELO, user.level)
    const [invitees, pendingInvitees, bountyLevel] = await Promise.all([
      inviteesPromise,
      pendingInviteesPromise,
      bountyLevelPromise,
    ])
    inviteState.invite = {
      isLoading: false,
      isError: false,
      user,
      invitees,
      pendingInvitees,
      bountyLevel,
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

subscribeKey(sessionState, "session", (session) => {
  //Set loading before doing async call
  inviteState.invite = {
    isLoading: true,
    isError: false,
  }
  refreshInviteState(session?.signer.EVM.address)
})
refreshInviteState(sessionState.session?.signer.EVM.address)
