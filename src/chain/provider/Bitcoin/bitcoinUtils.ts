"use server"

import { z } from "zod"

import { BITCOIN_FAMILY, BITCOIN_TESTNET_FAMILY } from "@/chain/types"
import { tatumConfig } from "@/configServerless"

const BalanceSchema = z.object({
  incoming: z.string().transform(parseFloat),
  outgoing: z.string().transform(parseFloat),
})

export const getBalance = async (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
  address: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }
  const resp = await fetch(
    `https://api.tatum.io/v3/bitcoin/address/balance/${address}`,
    {
      headers: {
        "x-api-key": config.apiKey,
      },
    },
  )
  if (!resp.ok) {
    throw new Error(`Failed to get balance for ${address} on ${family}`)
  }
  const parsedResp = BalanceSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse balance for ${address} on ${family} : ${parsedResp.error}`,
    )
  }

  return parsedResp.data
}

export type Transaction = {
  hash: string
  fee: number
  time: number
  inputs: Array<{
    coin: {
      address: string | null
      value: number
    }
  }>
  outputs: Array<{
    address: string | null
    value: number
  }>
}

const transactionSchema = z.object({
  hash: z.string(),
  fee: z.number(),
  time: z.number(),
  inputs: z.array(
    z.object({
      coin: z.object({
        address: z.string().nullable(),
        value: z.number(),
      }),
    }),
  ),
  outputs: z.array(
    z.object({
      address: z.string().nullable(),
      value: z.number(),
    }),
  ),
})

const transactionsSchema = z.array(transactionSchema)

export const getTransactions = async (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
  address: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }
  const resp = await fetch(
    `https://api.tatum.io/v3/bitcoin/transaction/address/${address}?pageSize=50`,
    {
      headers: {
        "x-api-key": config.apiKey,
      },
    },
  )
  if (!resp.ok) {
    throw new Error(`Failed to get transactions for ${address} on ${family}`)
  }
  const parsedResp = transactionsSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse transactions for ${address} on ${family} : ${parsedResp.error}}`,
    )
  }

  return parsedResp.data
}
