import { forIn, mapValues, memoize, pickBy, template } from "lodash"

import { getContractsVersion, getGoodIDUrl } from "../config"
import { deleteJson, fetchJson, g$AccountApi, g$Api, postJson } from "../utils"
import { type EVMSigner } from "@/login"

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
  signer: EVMSigner,
  firstName: string,
  chainId?: number,
  redirectUrl?: string,
): Promise<string> => {
  const url = new URL(getGoodIDUrl())
  const addQueryParam = (value: string, name: string) =>
    url.searchParams.append(name, value)

  const address = signer.address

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
  signer: EVMSigner,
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

const getAddressCacheKey = (address: string) =>
  `${address}_${getContractsVersion()}`

export const syncWhitelist = memoize(async (address: string) => {
  try {
    const res = await fetchJson(`/syncWhitelist/${address}`, g$Api())
    return res?.whitelisted
  } catch (e: unknown) {
    if (e instanceof Error) {
      console.log(`Failed to sync whitelist for ${address}: ${e.message}`)
    }

    syncWhitelist.cache.delete(getAddressCacheKey(address))
    return false
  }
}, getAddressCacheKey)
