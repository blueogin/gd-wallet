import { proxy, subscribe } from "valtio"
import { subscribeKey } from "valtio/utils"

import {
  InviteCodeState,
  inviteCodeState,
  setInviteCode,
} from "./inviteCodeStore"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import {
  BroadcastResult,
  ZERO_ADDRESS,
  estimateTypeAndFees,
  isSameAddress,
  sendTx,
} from "@/ethers-utils"
import { formatG$, isInviteRewardActive } from "@/gooddollar"
import { configureContracts } from "@/gooddollar/config"
import {
  canCollectBounty,
  getBountyLevel,
  getCollectBountyTx,
  getJoinTx,
  getUser,
  getWhitelistedOnChainOrDefault,
} from "@/gooddollar/methods/invite"
import { EVMSigner } from "@/login"
import { sessionState } from "@/login/context/SessionContext/storage"

//Commen constants to not trigger re-renders on re-assign
const loadingState = {
  state: "loading",
} as const

const bountyCollectedState = {
  state: "collectedBounty",
} as const

const notWhitelistedState = {
  state: "notWhitelisted",
} as const

const noInviteCodeState = {
  state: "noInviteCode",
} as const

const hasInviteCannotJoinState = {
  state: "hasInviteCode",
  canJoinAndCollectBounty: false,
} as const

const joinedButCannotCollectState = {
  state: "joinedInvite",
  canCollectBounty: false,
} as const

const noSignerState = {
  state: "error",
  reason: "No Signer!",
} as const

const isInactiveState = {
  state: "error",
  reason: "Invite reward contract is not active",
} as const

const whitelistedOnWrongChainState = {
  state: "error",
  reason: "Whitelisted on wrong chain",
} as const

export type JoinAndCollectInviteBountyState =
  | typeof loadingState
  | typeof notWhitelistedState
  | typeof noInviteCodeState
  | typeof hasInviteCannotJoinState
  | {
      state: "hasInviteCode"
      amount: number
      canJoinAndCollectBounty: true
      inviterAddress: string
      gasLimit: bigint
      joinAndCollectBounty: () => Promise<BroadcastResult>
    }
  | typeof joinedButCannotCollectState
  | {
      state: "joinedInvite"
      amount: number
      canCollectBounty: true
      inviterAddress: string
      gasLimit: bigint
      collectBounty: () => Promise<BroadcastResult>
    }
  | typeof bountyCollectedState
  | {
      state: "error"
      reason: string
    }

configureContracts(config.g$claim.contracts)
export const joinAndCollectInviteState = proxy<{
  state: JoinAndCollectInviteBountyState
}>({
  state: loadingState,
})

subscribe(joinAndCollectInviteState, () => {
  console.log("joinAndCollectInviteState", joinAndCollectInviteState.state)
})

//Normal flow: Join and collect bounty
//Special flow: Already joined, and not yet collected bounty
export const refresh = async (
  signer: EVMSigner | undefined,
  inviteCodeState: InviteCodeState,
) => {
  try {
    if (!signer) {
      joinAndCollectInviteState.state = noSignerState
      return
    }

    const user = await getUser(CELO_CHAIN_ID, signer.address)
    if (user.bountyPaid) {
      joinAndCollectInviteState.state = bountyCollectedState
      return
    }

    if (user.joinedAt === BigInt(0)) {
      joinAndCollectInviteState.state = notWhitelistedState
      return
    }

    //Check where the user was first whitelisted, if not CELO we don't support invite rewards
    const whitelistedOnChain = await getWhitelistedOnChainOrDefault(
      CELO_CHAIN_ID,
      signer.address,
    )
    if (whitelistedOnChain !== CELO_CHAIN_ID) {
      joinAndCollectInviteState.state = whitelistedOnWrongChainState
      return
    }

    //User not yet joined
    if (isSameAddress(user.invitedBy, ZERO_ADDRESS)) {
      if (!inviteCodeState.isValid) {
        joinAndCollectInviteState.state = noInviteCodeState
        return
      }

      // Self invite
      if (isSameAddress(inviteCodeState.inviterAddress, signer.address)) {
        joinAndCollectInviteState.state = hasInviteCannotJoinState
        return
      }

      if (!(await isInviteRewardActive(CELO_CHAIN_ID))) {
        joinAndCollectInviteState.state = isInactiveState
        return
      }

      const { gasLimit, ...broadcastRequest } = await getJoinTx(
        CELO_CHAIN_ID,
        signer.address,
        user.inviteCode,
        inviteCodeState.inviteCode,
      )

      const bounty = await getBountyLevel(CELO_CHAIN_ID, user.level)
      const inviteeBounty = bounty / BigInt(2)

      const joinAndCollectBounty = async () => {
        const broadcastOptions = await estimateTypeAndFees(CELO_CHAIN_ID)
        const broadCastResult = await sendTx(
          signer,
          gasLimit,
          broadcastRequest,
          broadcastOptions,
        )
        setInviteCode(null)
        //Subcription to inviteCodeState will shortly trigger a refresh
        return broadCastResult
      }

      joinAndCollectInviteState.state = {
        state: "hasInviteCode",
        amount: Number(formatG$(inviteeBounty, CELO_CHAIN_ID)),
        canJoinAndCollectBounty: true,
        inviterAddress: inviteCodeState.inviterAddress,
        gasLimit,
        joinAndCollectBounty,
      }
      return
    }
    //User has Joined but invite bounty not yet paid

    if (!(await isInviteRewardActive(CELO_CHAIN_ID))) {
      joinAndCollectInviteState.state = isInactiveState
      return
    }

    if (!(await canCollectBounty(CELO_CHAIN_ID, signer.address))) {
      joinAndCollectInviteState.state = joinedButCannotCollectState
      return
    }

    const { gasLimit, ...broadcastRequest } = await getCollectBountyTx(
      CELO_CHAIN_ID,
      signer.address,
    )

    const bounty = await getBountyLevel(CELO_CHAIN_ID, user.level)
    const inviteeBounty = bounty / BigInt(2)

    const collectBounty = async () => {
      const broadcastOptions = await estimateTypeAndFees(CELO_CHAIN_ID)
      const result = sendTx(
        signer,
        gasLimit,
        broadcastRequest,
        broadcastOptions,
      )
      refresh(signer, inviteCodeState)
      return result
    }

    joinAndCollectInviteState.state = {
      state: "joinedInvite",
      amount: Number(formatG$(inviteeBounty, CELO_CHAIN_ID)),
      canCollectBounty: true,
      inviterAddress: user.invitedBy,
      gasLimit,
      collectBounty,
    }
    return
  } catch (e) {
    console.log("Error refreshing joinInviteState", e)
    joinAndCollectInviteState.state = {
      state: "error",
      reason: e instanceof Error ? e.message : "Unknown error",
    }
  }
}

subscribeKey(sessionState, "session", (session) => {
  console.log("sessionState updated")
  refresh(session?.signer.EVM, inviteCodeState.state)
})
subscribeKey(inviteCodeState, "state", (state) => {
  console.log("inviteCodeState updated")
  refresh(sessionState.session?.signer.EVM, state)
})
refresh(sessionState.session?.signer.EVM, inviteCodeState.state)
