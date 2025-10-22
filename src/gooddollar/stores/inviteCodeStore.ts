import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import type { CELO_CHAIN_ID, XDC_CHAIN_ID } from "@/chain/chain-ids"

export type INVITEABLE_CHAIN_ID = typeof CELO_CHAIN_ID | typeof XDC_CHAIN_ID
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

type InviteCodeState = {
  inviteCode: string | null
}

export const inviteCodeStore = proxy<InviteCodeState>({
  inviteCode: getInviteCodeFromLocalStorage(),
})

subscribeKey(inviteCodeStore, "inviteCode", persistInviteCode)
