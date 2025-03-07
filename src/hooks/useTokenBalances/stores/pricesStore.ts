import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { getPrices } from "../fetchers/prices"
import { tokensStore } from "./tokensStore"
import { config } from "@/config"
import { Prices } from "@/tokens/types"

type PricesStore = {
  prices: Prices | undefined
  isLoading: boolean
  isValidating: boolean
  error: unknown | undefined
}

export const pricesStore = proxy<PricesStore>({
  prices: undefined,
  isLoading: true,
  isValidating: false,
  error: undefined,
})

//Wait for tokens to be fetched, to make sure the prices request will be served from cache
subscribeKey(tokensStore, "tokens", async (tokens) => {
  if (!tokens) {
    pricesStore.prices = undefined
    pricesStore.error = undefined
  }
  pricesStore.isValidating = true
  try {
    pricesStore.prices = await getPrices([config])
    pricesStore.error = undefined
  } catch (error) {
    console.error("Error fetching prices", error)
    pricesStore.error = error
  } finally {
    pricesStore.isLoading = false
    pricesStore.isValidating = false
  }
})
