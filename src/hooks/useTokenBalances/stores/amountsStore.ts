import { FixedNumber } from "ethers"
import { imap } from "itertools"
import { proxy } from "valtio"
import { proxyMap, subscribeKey } from "valtio/utils"

import { NormalizedAddressMap } from "../NormalizedAddressMap"
import { getAmountsForChain } from "../fetchers/amounts"
import { tokensStore } from "./tokensStore"
import { config } from "@/config"
import { sessionState } from "@/login/context/SessionContext/storage"
import { Tokens } from "@/tokens/types"

const AMOUNTS_REFRESH_INTERVAL_MS = 1000 * 60 * 3

type AmountsStore = {
  amounts: Map<number, NormalizedAddressMap<string, FixedNumber>>
  isLoading: boolean
  isValidating: boolean
}

export const amountsStore = proxy<AmountsStore>({
  amounts: proxyMap(),
  isLoading: true,
  isValidating: false,
})

export const refreshAmounts = async (
  tokens: Tokens | undefined,
  evmAddress: string | undefined,
  chainId: number | "all",
) => {
  amountsStore.isValidating = true
  try {
    if (!tokens || !evmAddress) {
      amountsStore.amounts.clear()
      return
    }
    if (chainId === "all") {
      const promises = imap(
        tokens.entries(),
        async ([chainId, tokensOfChain]) =>
          getAmountsForChain(config, tokensOfChain, evmAddress, chainId).then(
            (amounts) => {
              amountsStore.amounts.set(chainId, amounts)
            },
          ),
      )
      const r = await Promise.allSettled(promises)
      //Log errors, if any
      r.filter((p) => p.status === "rejected").forEach((p) =>
        console.error(p.reason),
      )
    } else {
      const tokensOfChain = tokens.get(chainId)
      if (tokensOfChain) {
        const amountsForChain = await getAmountsForChain(
          config,
          tokensOfChain,
          evmAddress,
          chainId,
        )
        amountsStore.amounts.set(chainId, amountsForChain)
      }
    }
  } finally {
    amountsStore.isLoading = false
    amountsStore.isValidating = false
  }
}
refreshAmounts(
  tokensStore.tokens,
  sessionState.session?.signer?.EVM.address,
  "all",
)
subscribeKey(tokensStore, "tokens", (tokens) => {
  const evmAddress = sessionState.session?.signer?.EVM.address
  refreshAmounts(tokens, evmAddress, "all")
})

subscribeKey(sessionState, "session", (session) => {
  const tokens = tokensStore.tokens
  const evmAddress = session?.signer?.EVM.address
  refreshAmounts(tokens, evmAddress, "all")
})

setInterval(
  () =>
    refreshAmounts(
      tokensStore.tokens,
      sessionState.session?.signer?.EVM.address,
      "all",
    ),
  AMOUNTS_REFRESH_INTERVAL_MS,
)
