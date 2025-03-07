import { proxy } from "valtio"

import { getTokens } from "../fetchers/tokens"
import { config } from "@/config"
import { Tokens } from "@/tokens/types"

const TOKENS_REFRESH_INTERVAL_MS = 1000 * 60 * 60

type TokensStore = {
  tokens: Tokens | undefined
  isLoading: boolean
  isValidating: boolean
  error: unknown | undefined
}

export const tokensStore = proxy<TokensStore>({
  tokens: undefined,
  isLoading: true,
  isValidating: false,
  error: undefined,
})

const refreshTokens = async () => {
  tokensStore.isValidating = true
  try {
    tokensStore.tokens = await getTokens([config])
    tokensStore.error = undefined
  } catch (error) {
    console.error("Error fetching tokens", error)
    tokensStore.error = error
  } finally {
    tokensStore.isLoading = false
    tokensStore.isValidating = false
  }
}

refreshTokens()
setInterval(refreshTokens, TOKENS_REFRESH_INTERVAL_MS)
