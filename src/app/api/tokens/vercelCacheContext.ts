import {
  SelectTokens,
  StorageContext,
  UpsertToken,
  UpsertTokens,
} from "./types"
import { newVercelConfig } from "@/configServerless"

export const vercelCacheContext: StorageContext = {
  async getAll(): Promise<SelectTokens> {
    return await getDataFromStorage()
  },

  async upsert(tokens: UpsertTokens): Promise<unknown> {
    const cachedTokens = await getDataFromStorage()
    const upsertTokens = mergeTokensFromCacheIntoFreshData(cachedTokens, tokens)
    return saveDataToStorage(upsertTokens)
  },
}

const mergeTokensFromCacheIntoFreshData = (
  existingTokens: UpsertTokens,
  newTokens: UpsertTokens,
): UpsertTokens => {
  const mergedTokensMap = new Map<string, UpsertToken>()

  for (const [chainId, tokens] of Object.entries(existingTokens)) {
    for (const token of tokens) {
      const key = `${chainId}-${token.address.toLowerCase()}`
      mergedTokensMap.set(key, token)
    }
  }

  for (const [chainId, tokens] of Object.entries(newTokens)) {
    for (const token of tokens) {
      const key = `${chainId}-${token.address.toLowerCase()}`
      mergedTokensMap.set(key, token)
    }
  }

  const result: UpsertTokens = {}
  for (const token of mergedTokensMap.values()) {
    ;(result[token.chainId] = result[token.chainId] || []).push(token)
  }

  return result
}

const saveDataToStorage = async (data: UpsertTokens) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.warn(
      "BLOB_READ_WRITE_TOKEN is not set, skipping saving tokens to Vercel Blob Storage",
    )
    return
  }
  const { put } = await import("@vercel/blob")
  return put("tokens", JSON.stringify(data), {
    access: "public",
    allowOverwrite: true,
  })
}

const getDataFromStorage = async (): Promise<SelectTokens> => {
  const fullUrl = `${newVercelConfig.storage.baseUrl}tokens`
  const response = await fetch(fullUrl)
  if (response.status !== 200) {
    console.warn(
      "failed to fetch tokens from Vercel Blob Storage",
      response.status,
      response.statusText,
    )
    return {}
  }
  return await response.json()
}
