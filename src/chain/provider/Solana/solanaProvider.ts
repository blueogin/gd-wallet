import { FixedNumber } from "ethers"
import { Address, createSolanaClient, isAddress } from "gill"
import { z } from "zod"

import { SUPPORTED_FAMILIES, SolanaProvider } from "./types"
import { SOLANA_CHAIN_ID, SOLANA_DEVNET_CHAIN_ID } from "@/chain/chain-ids"
import { SOLANA_DEVNET_FAMILY, SOLANA_FAMILY } from "@/chain/types"
import { config } from "@/config"
import { parseAmount, parseAmountBytes } from "@/ethers-utils"
import { NormalizedAddressMap } from "@/hooks/useTokenBalances/NormalizedAddressMap"

const getUrlOrMoniker = (family: SUPPORTED_FAMILIES) => {
  switch (family) {
    case SOLANA_FAMILY:
      return config.solanaRpcsUrls[SOLANA_CHAIN_ID]
    case SOLANA_DEVNET_FAMILY:
      return config.solanaRpcsUrls[SOLANA_DEVNET_CHAIN_ID] ?? "devnet"
  }
}

const AlchemyPortfolioResponseSchema = z.object({
  data: z.object({
    tokens: z.array(
      z.object({
        address: z.string(),
        tokenAddress: z.string().nullable(),
        tokenBalance: z.string(),
      }),
    ),
  }),
})

export const getSolanaProvider = (
  family: SUPPORTED_FAMILIES,
): SolanaProvider => {
  const { rpc } = createSolanaClient({ urlOrMoniker: getUrlOrMoniker(family) })
  return {
    family,
    getAddressForName: async () => Promise.resolve(null),
    getNameForAddress: async () => Promise.resolve(null),
    isValidAddress: isAddress,
    getAmounts: async (_, tokensOfChain, address) => {
      const amountsForChain = new NormalizedAddressMap<string, FixedNumber>(
        family,
      )

      // Alchemy api currently not supported for devnet, so here only native is fetched
      if (family === SOLANA_DEVNET_FAMILY) {
        for (const token of tokensOfChain.values()) {
          try {
            if (tokensOfChain.native?.isEqual(token)) {
              const { value } = await rpc.getBalance(address as Address).send()
              if (value > 0) {
                const amount = parseAmount(value, token.decimals)
                amountsForChain.set(token.address, amount)
              }
            } else {
              const response = await rpc
                .getTokenAccountsByOwner(
                  address as Address,
                  { mint: token.address as Address },
                  { encoding: "jsonParsed" },
                )
                .send()
              if (response.value.length === 0) {
                continue
              }
              const parsedTokenAmount =
                response.value[0].account.data.parsed.info.tokenAmount
              const amount = parseAmount(
                parsedTokenAmount.amount,
                parsedTokenAmount.decimals,
              )
              amountsForChain.set(token.address, amount)
            }
          } catch (error) {
            console.warn(
              `Error fetching token balance for ${token.address} on Solana:`,
              error,
            )
            continue
          }
        }
      } else {
        const url = `https://api.g.alchemy.com/data/v1/${config.alchemyConfig.clientApiKey}/assets/tokens/balances/by-address`
        try {
          const response = await fetch(url, {
            method: "POST",
            headers: {
              Accept: "application/json",
            },
            body: JSON.stringify({
              addresses: [
                {
                  address,
                  networks: ["solana-mainnet"],
                },
              ],
              includeNativeTokens: true,
            }),
          })
          if (!response.ok) {
            console.error("Failed to fetch data from alchemy", response)
            return amountsForChain
          }
          const parsedAlchemyResult = AlchemyPortfolioResponseSchema.safeParse(
            await response.json(),
          )
          if (!parsedAlchemyResult.success) {
            console.error(
              "Error parsing data from alchemy",
              parsedAlchemyResult.error,
            )
            return amountsForChain
          }
          for (const token of parsedAlchemyResult.data.data.tokens) {
            if (!token.tokenBalance) {
              continue
            }
            const tokenOfChain = token.tokenAddress
              ? tokensOfChain.get(token.tokenAddress)
              : tokensOfChain.native
            if (tokenOfChain) {
              const balance = parseAmountBytes(
                token.tokenBalance,
                tokenOfChain.decimals,
              )
              if (!balance.isZero()) {
                amountsForChain.set(tokenOfChain.address, balance)
              }
            }
          }
        } catch (error) {
          console.error(error)
        }
      }
      return amountsForChain
    },
    getTransactions: async (chainId, address) => {
      console.log("TODO Lookup transactions for Solana", chainId, address)
      return []
    },
  }
}
