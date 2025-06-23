import { FixedNumber } from "ethers"
import {
  Address,
  MicroLamports,
  Transaction,
  TransactionMessageBytesBase64,
  compileTransaction,
  createNoopSigner,
  createSolanaClient,
  createTransaction,
  getBase64Decoder,
  getBase64EncodedWireTransaction,
  isAddress,
  lamports,
} from "gill"
import { getTransferSolInstruction } from "gill/programs"
import {
  TOKEN_2022_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
  getAssociatedTokenAccountAddress,
  getCreateAssociatedTokenIdempotentInstruction,
  getTransferInstruction,
} from "gill/programs/token"
import { z } from "zod"

import { confirmTransaction } from "./solanaUtils"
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
  const SolanaClient = createSolanaClient({
    urlOrMoniker: getUrlOrMoniker(family),
  })
  const { rpc } = SolanaClient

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

    createSendSolTransaction: async (
      source,
      destination,
      amount,
    ): Promise<Transaction> => {
      const noopSourceSigner = createNoopSigner(source)
      const { value: latestBlockhash } = await rpc.getLatestBlockhash().send()
      const tx = createTransaction({
        version: "legacy",
        feePayer: noopSourceSigner,
        instructions: [
          getTransferSolInstruction({
            source: noopSourceSigner,
            destination,
            amount,
          }),
        ],
        //Valid for 90 seconds - see durable nonces
        latestBlockhash,
      })
      return compileTransaction(tx)
    },

    createSendSplTransaction: async (
      source,
      destination,
      mint,
      tokenProgram,
      amount,
    ): Promise<Transaction> => {
      const noopSourceSigner = createNoopSigner(source)
      const sourceAta = await getAssociatedTokenAccountAddress(
        mint,
        source,
        tokenProgram,
      )

      const destinationAta = await getAssociatedTokenAccountAddress(
        mint,
        destination,
        tokenProgram,
      )

      const { value: latestBlockhash } = await rpc.getLatestBlockhash().send()
      const tx = createTransaction({
        feePayer: noopSourceSigner,
        version: "legacy",
        instructions: [
          // create idempotent will gracefully fail if the ata already exists. this is the gold standard!
          getCreateAssociatedTokenIdempotentInstruction({
            mint,
            payer: noopSourceSigner,
            tokenProgram,
            owner: destination,
            ata: destinationAta,
          }),
          getTransferInstruction(
            {
              source: sourceAta,
              authority: noopSourceSigner,
              destination: destinationAta,
              amount,
            },
            { programAddress: tokenProgram },
          ),
        ],
        //Valid for 90 seconds - see durable nonces
        latestBlockhash,
      })
      return compileTransaction(tx)
    },

    getTokenProgramForMint: async (source, mint) => {
      const response = await rpc
        .getTokenAccountsByOwner(
          source,
          {
            mint,
          },
          { encoding: "base64" },
        )
        .send()

      for (const account of response.value) {
        const { owner, lamports } = account.account
        if (
          lamports > 0 &&
          (owner === TOKEN_PROGRAM_ADDRESS ||
            owner === TOKEN_2022_PROGRAM_ADDRESS)
        ) {
          return owner
        }
      }
      throw new Error(
        `No token program found for mint ${mint} owned by ${source}`,
      )
    },

    getBaseFee: async (tx) => {
      const base64EncodedMessage = getBase64Decoder().decode(
        tx.messageBytes,
      ) as TransactionMessageBytesBase64
      const response = await rpc.getFeeForMessage(base64EncodedMessage).send()
      if (!response.value) {
        throw new Error("Failed to fetch base fee for the transaction")
      }
      return lamports(response.value)
    },

    getPrioritizationFee: async () => {
      const response = await rpc.getRecentPrioritizationFees().send()
      if (!response.values) {
        throw new Error("Failed to fetch prioritization fee")
      }

      const responseArray = Array.from(response.values())
      if (responseArray.length === 0) {
        return BigInt(0) as MicroLamports
      }
      let accumulatedFee = BigInt(0)
      for (const fee of responseArray) {
        accumulatedFee += fee.prioritizationFee
      }
      const avgFee = accumulatedFee / BigInt(responseArray.length)
      return avgFee as MicroLamports
    },

    getComputeUnits: async (tx) => {
      const simulationResult = await SolanaClient.simulateTransaction(tx)
      return simulationResult.value.unitsConsumed ?? BigInt(0)
    },

    getAtaCreationCost: async (destination, mint, tokenProgram) => {
      const destinationAta = await getAssociatedTokenAccountAddress(
        mint,
        destination,
        tokenProgram,
      )
      const balance = await rpc.getBalance(destinationAta).send()
      if (balance.value <= BigInt(0)) {
        return await rpc.getMinimumBalanceForRentExemption(BigInt(165)).send()
      }
      return lamports(BigInt(0))
    },

    broadcastTransaction: async (tx) => {
      const encodedTx = getBase64EncodedWireTransaction(tx)
      const signature = await rpc
        .sendTransaction(encodedTx, { encoding: "base64" })
        .send()
      console.info("Solana Tx Signature", signature)
      const confirmation = await confirmTransaction(
        SolanaClient,
        signature,
        "finalized",
      )
      console.info("Solana Tx Confirmation", confirmation)
      return signature
    },
  }
}
