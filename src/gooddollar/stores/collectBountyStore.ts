import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import {
  type BroadcastRequest,
  isSameAddress,
  ZERO_ADDRESS,
} from "@/ethers-utils"
import { configureContracts, formatG$ } from "@/gooddollar"
import { identityStore } from "@/gooddollar/stores/identityStore"
import { inviteCodeStore } from "@/gooddollar/stores/inviteCodeStore"
import { inviteStore } from "@/gooddollar/stores/inviteStore"
import { getTx } from "@/gooddollar/stores/utils"
import { sessionState } from "@/login/context/SessionContext/storage"

const isLoadingState = {
  isLoading: true,
} as const

type CollectBountyState = {
  isLoading: false
  canCollect: true
  amount: number
  gasLimit: bigint
  collectRequest: BroadcastRequest
}

const canNotCollectState = {
  isLoading: false,
  canCollect: false,
} as const

type CollectBountyStore =
  | typeof isLoadingState
  | typeof canNotCollectState
  | CollectBountyState

configureContracts(config.g$claim.contracts)
export const collectBountyStore = proxy<{ state: CollectBountyStore }>({
  state: isLoadingState,
})

const refreshCollectStore = async () => {
  collectBountyStore.state = isLoadingState

  try {
    const address = sessionState.addresses?.get("EVM")
    const identityState = identityStore[CELO_CHAIN_ID]
    const inviteState = inviteStore[CELO_CHAIN_ID]

    if (!address || identityState.isLoading || inviteState.isLoading) {
      collectBountyStore.state = isLoadingState
      return
    }

    if (identityState.isError || inviteState.isError) {
      console.warn("Error loading identity or invite state")
      collectBountyStore.state = canNotCollectState
      return
    }

    if (!inviteState.active || inviteState.user.bountyPaid) {
      collectBountyStore.state = canNotCollectState
      return
    }

    const amount = Number(
      formatG$(inviteState.bountyLevel.bounty / BigInt(2), CELO_CHAIN_ID),
    )

    if (inviteState.canCollectBounty) {
      const callData = await inviteState.getCollectCallData()
      const { gasLimit, ...broadCastRequest } = await getTx(
        CELO_CHAIN_ID,
        address,
        callData,
      )
      collectBountyStore.state = {
        isLoading: false,
        canCollect: true,
        amount,
        gasLimit,
        collectRequest: broadCastRequest,
      }
      return
    }

    if (
      !identityState.isWhitelisted ||
      identityState.whitelistedOnChainOrDefault !== CELO_CHAIN_ID
    ) {
      console.log("Wrong whitelist status", identityState)
      collectBountyStore.state = canNotCollectState
      return
    }

    const inviteCode = inviteCodeStore.inviteCode
    if (!inviteCode) {
      console.log("No inviter code")
      collectBountyStore.state = canNotCollectState
      return
    }

    const inviterAddress = await inviteState.getAddressForInviteCode(inviteCode)
    if (isSameAddress(inviterAddress, ZERO_ADDRESS)) {
      console.log("No need in joining Zero Address")
      collectBountyStore.state = canNotCollectState
      return
    }

    if (isSameAddress(inviterAddress, address)) {
      console.log("Attempted self-invite")
      collectBountyStore.state = canNotCollectState
      return
    }

    const callData = await inviteState.getJoinCallData(inviteCode)
    const { gasLimit, ...broadCastRequest } = await getTx(
      CELO_CHAIN_ID,
      address,
      callData,
    )
    collectBountyStore.state = {
      isLoading: false,
      canCollect: true,
      amount,
      gasLimit,
      collectRequest: broadCastRequest,
    }
    return
  } catch (e) {
    console.error("Error in collect bounty store", e)
    collectBountyStore.state = canNotCollectState
  }
}

subscribeKey(collectBountyStore, "state", () => {
  console.log("collectBountyStore state changed", collectBountyStore.state)
})

subscribeKey(sessionState, "addresses", () => refreshCollectStore())
subscribeKey(identityStore, CELO_CHAIN_ID, () => refreshCollectStore())
subscribeKey(inviteStore, CELO_CHAIN_ID, () => refreshCollectStore())
subscribeKey(inviteCodeStore, "inviteCode", () => refreshCollectStore())

refreshCollectStore()
