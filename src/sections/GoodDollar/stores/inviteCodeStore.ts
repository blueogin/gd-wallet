import { isAddress } from "ethers"
import { proxy, subscribe } from "valtio"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { ZERO_ADDRESS, isSameAddress } from "@/ethers-utils"
import { configureContracts, getInviterAddress } from "@/gooddollar"

const INVITE_CODE_STORAGE_KEY = "inviteCode"
const persistInviteCode = (inviteCode: string | null) => {
  if (typeof localStorage === "undefined") {
    return
  }
  if (inviteCode) {
    localStorage.setItem(INVITE_CODE_STORAGE_KEY, inviteCode)
  } else {
    localStorage.removeItem(INVITE_CODE_STORAGE_KEY)
  }
}

const getInviteCodeFromLocalStorage = () => {
  if (typeof localStorage === "undefined") {
    return null
  }
  return localStorage.getItem(INVITE_CODE_STORAGE_KEY)
}

const invalidCodeState = {
  isValid: false,
} as const

export type InviteCodeState =
  | {
      isValid: true
      inviteCode: string
      inviterAddress: string
    }
  | typeof invalidCodeState

configureContracts(config.g$claim.contracts)
export const inviteCodeState = proxy<{ state: InviteCodeState }>({
  state: invalidCodeState,
})
subscribe(inviteCodeState, () => {
  console.log("inviteCodeState", inviteCodeState.state)
})

export const setInviteCode = async (inviteCode: string | null) => {
  //Do nothing if trying to set the same invite code
  if (
    inviteCodeState.state.isValid &&
    inviteCode === inviteCodeState.state.inviteCode
  ) {
    return
  }

  persistInviteCode(inviteCode)
  if (!inviteCode) {
    inviteCodeState.state = invalidCodeState
    return
  }

  const inviterAddress = await getInviterAddress(CELO_CHAIN_ID, inviteCode)
  if (
    isAddress(inviterAddress) &&
    !isSameAddress(inviterAddress, ZERO_ADDRESS)
  ) {
    inviteCodeState.state = {
      isValid: true,
      inviteCode,
      inviterAddress,
    }
    return
  }
  inviteCodeState.state = invalidCodeState
  return
}

const refreshState = () => {
  const inviteCode = getInviteCodeFromLocalStorage()
  setInviteCode(inviteCode)
}
refreshState()
