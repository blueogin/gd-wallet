import { FixedNumber } from "ethers"
import { type Address, isAddress } from "gill"
import { createSolanaClient } from "gill"

import { SUPPORTED_FAMILIES, SolanaProvider } from "./types"
import { SOLANA_CHAIN_ID, SOLANA_DEVNET_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { parseAmount } from "@/ethers-utils"
import { NormalizedAddressMap } from "@/hooks/useTokenBalances/NormalizedAddressMap"

const getUrlOrMoniker = (family: SUPPORTED_FAMILIES) => {
  switch (family) {
    case "SOLANA":
      return config.solanaRpcsUrls[SOLANA_CHAIN_ID]
    case "SOLANA_DEVNET":
      return config.solanaRpcsUrls[SOLANA_DEVNET_CHAIN_ID] ?? "devnet"
  }
}

export const getSolanaProvider = (
  family: SUPPORTED_FAMILIES,
): SolanaProvider => {
  const urlOrMoniker = getUrlOrMoniker(family)
  const { rpc } = createSolanaClient({ urlOrMoniker })

  return {
    family,
    getAddressForName: async () => Promise.resolve(null),
    getNameForAddress: async () => Promise.resolve(null),
    isValidAddress: isAddress,
    getAmounts: async (_, tokensOfChain, address) => {
      const amountsForChain = new NormalizedAddressMap<string, FixedNumber>()
      const token = tokensOfChain.native
      if (!token) {
        return amountsForChain
      }

      const { value } = await rpc.getBalance(address as Address).send()
      if (value > 0) {
        const amount = parseAmount(value, token.decimals)
        amountsForChain.set(token.address, amount)
      }

      return amountsForChain
    },
    getTransactions: async (chainId, address) => {
      console.log("TODO Lookup transactions for Solana", chainId, address)
      return []
    },
  }
}
