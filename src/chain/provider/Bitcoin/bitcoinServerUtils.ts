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

const unspentUTXOSchema = z.object({
  address: z.string(),
  txHash: z.string(),
  index: z.number(),
  value: z.number(),
})
const unspentUTXOsSchema = z.array(unspentUTXOSchema)

export const getUnspentUtxos = async (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
  address: string,
  totalValueBtc: number,
) => {
  if (totalValueBtc <= 0) {
    return []
  }
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }

  const resp = await fetch(
    `https://api.tatum.io/v4/data/utxos?chain=${config.endpoint}&address=${address}&totalValue=${totalValueBtc}`,
    {
      headers: {
        "x-api-key": config.apiKey,
      },
    },
  )

  if (!resp.ok) {
    throw new Error(`Failed to get unspent UTXOs for ${address} on ${family}`)
  }
  const parsedResp = unspentUTXOsSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse unspent UTXOs for ${address} on ${family} : ${parsedResp.error}}`,
    )
  }
  return parsedResp.data
}

const networkFeeSchema = z.object({
  fast: z.number(),
  medium: z.number(),
  slow: z.number(),
  block: z.number(),
})

export const getNetworkFeeSatsPerByte = async (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }

  const resp = await fetch("https://api.tatum.io/v3/blockchain/fee/BTC", {
    headers: {
      "x-api-key": config.apiKey,
    },
  })

  const parsedResp = networkFeeSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse networkFees on ${family} : ${parsedResp.error}}`,
    )
  }
  return parsedResp.data
}

const transactionResponseSchema = z.object({
  txId: z.string(),
})

export const broadcastTransaction = async (
  family: typeof BITCOIN_FAMILY | typeof BITCOIN_TESTNET_FAMILY,
  txData: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }

  const body = JSON.stringify({ txData })
  const resp = await fetch(`https://api.tatum.io/v3/bitcoin/broadcast`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
    },
    body,
  })

  const parsedResp = transactionResponseSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse broadcastTransaction on ${family} : ${parsedResp.error}}`,
    )
  }
  return parsedResp.data
}
