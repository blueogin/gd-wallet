import type { Signer } from "ethers/providers"
import { forIn, mapValues, pickBy, template } from "lodash"

import { getGoodIDUrl } from "../config"
import { deleteJson, g$AccountApi, g$Api, postJson } from "../utils"

type ISigner = Pick<Signer, "signMessage">

const FV_IDENTIFIER_MSG2 = template(
  `Sign this message to request verifying your account <%= address %> and to create your own secret unique identifier for your anonymized record.
You can use this identifier in the future to delete this anonymized record.
WARNING: do not sign this message unless you trust the website/application requesting this signature.`,
)

const getDefaultRedirectUrl = (): string => {
  const url = new URL(window.location.href)

  url.search = ""
  return url.toString()
}

export const generateGoodIDLink = async (
  signer: ISigner,
  address: string,
  firstName: string,
  chainId?: number,
  redirectUrl?: string,
): Promise<string> => {
  const url = new URL(getGoodIDUrl())
  const addQueryParam = (value: string, name: string) =>
    url.searchParams.append(name, value)

  const goodIdSig = await signer.signMessage(FV_IDENTIFIER_MSG2({ address }))

  const queryParams = {
    account: address,
    chain: chainId,
    fvsig: goodIdSig,
    firstname: firstName,
    rdu: redirectUrl ?? getDefaultRedirectUrl(),
    isDelta: true,
  }

  forIn(mapValues(pickBy(queryParams), String), addQueryParam)
  return url.toString()
}

export const parseGoodIDRedirectUrl = (
  chainId?: number,
  redirectUrl?: string,
): boolean => {
  const { searchParams } = new URL(redirectUrl ?? window.location.href)

  if (
    !searchParams.has("verified") ||
    (chainId && String(chainId) !== searchParams.get("chain"))
  ) {
    return false
  }

  if (searchParams.get("verified") !== String(true)) {
    throw new Error(
      searchParams.get("reason") ??
        "Failed to verify due to the unknown / unexpected error",
    )
  }

  return true
}

export const removeGoodIDPersonalData = async (
  signer: ISigner,
  address: string,
): Promise<void> => {
  const goodIdSig = await signer.signMessage(FV_IDENTIFIER_MSG2({ address }))

  const { token } = await postJson(
    "/auth/fv2",
    {
      fvsig: goodIdSig,
      account: address,
    },
    g$Api(),
  )

  const { success, error } = await deleteJson(
    `/verify/face/${encodeURIComponent(goodIdSig)}`,
    g$AccountApi(token),
  )

  if (!success) {
    throw new Error("Failed to remove GoodID personal data: " + error)
  }
}
