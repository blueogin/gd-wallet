import { proxy, useSnapshot } from "valtio"

import type { TokenIdentifier } from "@/tokens/types"

type SendForm = {
  toAddress: string | undefined
  toEns: string | undefined
  amount: string | undefined
  tokenId: TokenIdentifier | undefined
}

const formState = proxy<SendForm>({
  toAddress: undefined,
  toEns: undefined,
  amount: undefined,
  tokenId: undefined,
})

export const useFormSnapshot = () => useSnapshot(formState)

export const setToAddress = (toAddress: string | undefined) =>
  (formState.toAddress = toAddress)
export const setToEns = (toEns: string | undefined) => (formState.toEns = toEns)
export const setAmount = (amount: string | undefined) =>
  (formState.amount = amount)
export const setTokenId = (tokenId: TokenIdentifier | undefined) =>
  (formState.tokenId = tokenId)

export const resetFormData = () => {
  formState.toAddress = undefined
  formState.toEns = undefined
  formState.amount = undefined
  formState.tokenId = undefined
}
