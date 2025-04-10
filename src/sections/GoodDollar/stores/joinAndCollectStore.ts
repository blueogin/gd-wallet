import { encodeBase58 } from "ethers"
import { proxy, subscribe } from "valtio"
import { subscribeKey } from "valtio/utils"

import { identityStore } from "./identityStore"
import { inviteCodeState, setInviteCode } from "./inviteCodeStore"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import {
  BroadcastResult,
  ZERO_ADDRESS,
  estimateTypeAndFees,
  isSameAddress,
  sendTx,
} from "@/ethers-utils"
import { configureContracts, formatG$ } from "@/gooddollar"
import {
  canCollectBounty,
  getBountyLevel,
  getCollectBountyTx,
  getInviterAddress,
  getJoinTx,
  getUser,
  isInviteRewardActive,
} from "@/gooddollar/methods/invite"
import { sessionState } from "@/login/context/SessionContext/storage"

const isLoadingState = {
  step: "loading",
} as const

const bountyCollectedState = {
  step: "collectedBounty",
} as const

type errorState = {
  step: "error"
  reason: string
}

type canJoinState = {
  step: "canJoin"
  gasLimit: bigint
  join: () => Promise<BroadcastResult>
}

type canJoinInviterAndCollectState = {
  step: "canJoinInviterAndCollect"
  bountyAmount: number
  gasLimit: bigint
  joinAndCollect: () => Promise<BroadcastResult>
}

type canCollectState = {
  step: "canCollect"
  bountyAmount: number
  gasLimit: bigint
  collect: () => Promise<BroadcastResult>
}

const noSignerError: errorState = {
  step: "error",
  reason: "No Signer!",
} as const

const inviteRewardNotActiveError: errorState = {
  step: "error",
  reason: "Invite reward is not active",
} as const

const whitelistedOnWrongChainError: errorState = {
  step: "error",
  reason: "User is whitelisted on the wrong chain",
} as const

const selfInviteError: errorState = {
  step: "error",
  reason: "User is trying to self-invite",
} as const

const cantCollectError: errorState = {
  step: "error",
  reason: "User cannot collect bounty",
} as const

const identityError: errorState = {
  step: "error",
  reason: "Identity is error",
} as const

const userNotWhitelistedError: errorState = {
  step: "error",
  reason: "User is not whitelisted",
} as const

/**
 * Three types of flows, supported :
 * 1. Join Zero Address to get own invite code. No bounty.
 * 2. Join Inviter and collect bounty.
 * 3. User already joined without collecting his bounty. Collect bounty.
 */

type JoinAndCollectStore =
  | typeof isLoadingState
  | canJoinState
  | canJoinInviterAndCollectState
  | canCollectState
  | typeof bountyCollectedState
  | errorState

configureContracts(config.g$claim.contracts)
export const joinAndCollectStore = proxy<{ state: JoinAndCollectStore }>({
  state: isLoadingState,
})

const calculateInviteCode = async (address: string) => {
  const codeBuffer = Buffer.from(address.slice(2), "hex")
  const bs58 = encodeBase58(codeBuffer)
  for (let codeLength = 10; codeLength < 31; codeLength++) {
    const code = bs58.slice(0, codeLength)
    const addressForCode = await getInviterAddress(CELO_CHAIN_ID, code)
    if (isSameAddress(address, addressForCode)) {
      throw new Error("Address already registered!")
    }
    if (isSameAddress(ZERO_ADDRESS, addressForCode)) {
      return code
    }
  }
  throw new Error("Couldn't find unique invite code!")
}

export const refreshJoinAndCollectStore = async () => {
  joinAndCollectStore.state = isLoadingState
  try {
    const signer = sessionState.session?.signer.EVM
    if (!signer) {
      joinAndCollectStore.state = noSignerError
      return
    }

    const identity = identityStore.state
    if (identity.isLoading) {
      joinAndCollectStore.state = isLoadingState
      return
    }

    if (identity.isError) {
      joinAndCollectStore.state = identityError
      return
    }

    const user = await getUser(CELO_CHAIN_ID, signer.address)
    if (user.bountyPaid) {
      joinAndCollectStore.state = bountyCollectedState
      return
    }

    if (!identity.isWhitelisted) {
      joinAndCollectStore.state = userNotWhitelistedError
      return
    }

    const isActive = await isInviteRewardActive(CELO_CHAIN_ID)
    if (!isActive) {
      joinAndCollectStore.state = inviteRewardNotActiveError
      return
    }

    const inviteCode = inviteCodeState.state

    //////////////////////////////
    // JOIN TO REVEAL REFFERAL  //
    //////////////////////////////
    if (
      user.inviteCode.length === 0 &&
      (!inviteCode.isValid ||
        identity.whitelistedOnChainOrDefault !== CELO_CHAIN_ID)
    ) {
      const join = async () => {
        const broadcastOptions = await estimateTypeAndFees(CELO_CHAIN_ID)
        const myCode = await calculateInviteCode(signer.address)
        const { gasLimit, ...broadcastRequest } = await getJoinTx(
          CELO_CHAIN_ID,
          signer.address,
          myCode,
          "",
        )
        const result = await sendTx(
          signer,
          gasLimit,
          broadcastRequest,
          broadcastOptions,
        )
        refreshJoinAndCollectStore()
        return result
      }

      joinAndCollectStore.state = {
        step: "canJoin",
        //Hardcode to 200K so we don't have to
        gasLimit: BigInt(175_000),
        join,
      }
      return
    }

    //////////////////////////////
    // JOIN AND COLLECT BOUNTY  //
    //////////////////////////////

    //Users first registered on Fuse cannot collect
    if (identity.whitelistedOnChainOrDefault !== CELO_CHAIN_ID) {
      joinAndCollectStore.state = whitelistedOnWrongChainError
      return
    }

    // User can re-join from ZERO_ADDRESS to collect his bounty
    if (isSameAddress(user.invitedBy, ZERO_ADDRESS) && inviteCode.isValid) {
      if (isSameAddress(inviteCode.inviterAddress, signer.address)) {
        joinAndCollectStore.state = selfInviteError
        return
      }

      const { gasLimit, ...broadcastRequest } = await getJoinTx(
        CELO_CHAIN_ID,
        signer.address,
        user.inviteCode,
        inviteCode.inviteCode,
      )

      const joinAndCollect = async () => {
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
      const bounty = await getBountyLevel(CELO_CHAIN_ID, user.level)
      const inviteeBounty = bounty / BigInt(2)
      joinAndCollectStore.state = {
        step: "canJoinInviterAndCollect",
        bountyAmount: Number(formatG$(inviteeBounty, CELO_CHAIN_ID)),
        gasLimit,
        joinAndCollect,
      }
    }

    /////////////////////
    // COLLECT BOUNTY  //
    /////////////////////
    const canCollect = await canCollectBounty(CELO_CHAIN_ID, signer.address)
    if (!canCollect) {
      joinAndCollectStore.state = cantCollectError
      return
    }

    const { gasLimit, ...broadcastRequest } = await getCollectBountyTx(
      CELO_CHAIN_ID,
      signer.address,
    )

    const collect = async () => {
      const broadcastOptions = await estimateTypeAndFees(CELO_CHAIN_ID)
      const result = await sendTx(
        signer,
        gasLimit,
        broadcastRequest,
        broadcastOptions,
      )
      refreshJoinAndCollectStore()
      return result
    }

    const bounty = await getBountyLevel(CELO_CHAIN_ID, user.level)
    const inviteeBounty = bounty / BigInt(2)
    joinAndCollectStore.state = {
      step: "canCollect",
      bountyAmount: Number(formatG$(inviteeBounty, CELO_CHAIN_ID)),
      gasLimit,
      collect,
    }
    return
  } catch (e) {
    console.error(e)
    joinAndCollectStore.state = {
      step: "error",
      reason: e instanceof Error ? e.message : "Unknown error",
    }
  }
}

subscribeKey(sessionState, "addresses", () => {
  refreshJoinAndCollectStore()
})

subscribeKey(inviteCodeState, "state", () => {
  refreshJoinAndCollectStore()
})

subscribeKey(identityStore, "state", () => {
  refreshJoinAndCollectStore()
})

subscribe(joinAndCollectStore, () => {
  console.log("joinAndCollectStore", joinAndCollectStore.state)
})

refreshJoinAndCollectStore()
