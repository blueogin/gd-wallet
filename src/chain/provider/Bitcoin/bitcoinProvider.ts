import * as bitcoin from "bitcoinjs-lib"
import { FixedNumber, parseUnits } from "ethers/utils"

import { getBalance } from "./bitcoinUtils"
import { BitcoinProvider } from "./types"
import { BITCOIN_FAMILY, BITCOIN_TESTNET_FAMILY } from "@/chain/types"
import { parseAmountWei } from "@/ethers-utils/utils"
import { getAllBitcoinTransactions } from "@/hooks/useLedger/tatumBitcoinHandler"
import { NormalizedAddressMap } from "@/hooks/useTokenBalances/NormalizedAddressMap"

export const getBitcoinProvider = (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
): BitcoinProvider => {
  const network =
    family === BITCOIN_FAMILY
      ? bitcoin.networks.bitcoin
      : bitcoin.networks.testnet
  return {
    family,
    getAddressForName: async () => Promise.resolve(null),
    getNameForAddress: async () => Promise.resolve(null),
    isValidAddress: (address) => {
      try {
        return bitcoin.address.toOutputScript(address, network) !== null
      } catch {
        return false
      }
    },

    getAmounts: async (_, tokensOfChain, address) => {
      const amountsForChain = new NormalizedAddressMap<string, FixedNumber>()
      const token = tokensOfChain.native
      if (!token) {
        return amountsForChain
      }
      const { incoming, outgoing } = await getBalance(family, address)
      const balance = incoming - outgoing
      if (balance) {
        const satoshis = parseUnits(
          balance.toFixed(token.decimals),
          token.decimals,
        )
        const amount = parseAmountWei(satoshis, token.decimals)
        amountsForChain.set(token.address, amount)
      }
      return amountsForChain
    },
    getTransactions: async (_, address) =>
      getAllBitcoinTransactions(family, address),
  }
}
