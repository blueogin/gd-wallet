"use server"

import { parseUnits } from "ethers"
import { z } from "zod"

import { SUPPORTED_FAMILIES } from "./types"
import {
  BITCOIN_FAMILY,
  BITCOIN_TESTNET_FAMILY,
  DOGE_FAMILY,
  DOGE_TESTNET_FAMILY,
} from "@/chain/types"
import { tatumConfig } from "@/configServerless"

const BalanceSchema = z.object({
  incoming: z.string().transform(parseFloat),
  outgoing: z.string().transform(parseFloat),
})

const getChainName = (family: SUPPORTED_FAMILIES) => {
  switch (family) {
    case BITCOIN_FAMILY:
    case BITCOIN_TESTNET_FAMILY:
      return "bitcoin"
    case DOGE_FAMILY:
    case DOGE_TESTNET_FAMILY:
      return "dogecoin"
  }
}

export const getRawTransaction = async (
  family: SUPPORTED_FAMILIES,
  txHash: string,
): Promise<string> => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }

  const resp = await fetch(config.rpcUrl, {
    headers: {
      "x-api-key": config.apiKey,
      "content-type": "application/json",
    },
    method: "POST",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getrawtransaction",
      params: [txHash],
    }),
  })
  if (!resp.ok) {
    console.error("getRawTransaction", resp)
    throw new Error(
      `Failed to call RPC for ${family}: ${resp.status}-${resp.statusText}`,
    )
  }
  return (await resp.json()).result
}

export const getBalance = async (
  family: SUPPORTED_FAMILIES,
  address: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }
  const chainName = getChainName(family)
  const resp = await fetch(
    `https://api.tatum.io/v3/${chainName}/address/balance/${address}`,
    {
      headers: {
        "x-api-key": config.apiKey,
      },
    },
  )
  if (!resp.ok) {
    throw new Error(
      `Failed to get balance for ${address} on ${family}: ${resp.status}-${resp.statusText}`,
    )
  }
  const parsedResp = BalanceSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse balance for ${address} on ${family} : ${parsedResp.error}`,
    )
  }

  return parsedResp.data
}

const coercedNumber = z.preprocess((val) => {
  //Doge + DogeTestnet returns as string in whole units :/
  if (typeof val === "string") {
    return Number(parseUnits(val, 8))
  }
  return val
}, z.number())

const transactionSchema = z.object({
  hash: z.string(),
  fee: coercedNumber,
  time: z.number(),
  inputs: z.array(
    z.object({
      coin: z.object({
        address: z.string().nullable(),
        value: coercedNumber,
      }),
    }),
  ),
  outputs: z.array(
    z.object({
      address: z.string().nullable(),
      value: coercedNumber,
    }),
  ),
})

const transactionsSchema = z.array(transactionSchema)

export const getTransactions = async (
  family: SUPPORTED_FAMILIES,
  address: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }
  const chainName = getChainName(family)
  const resp = await fetch(
    `https://api.tatum.io/v3/${chainName}/transaction/address/${address}?pageSize=50`,
    {
      headers: {
        "x-api-key": config.apiKey,
      },
    },
  )
  if (!resp.ok) {
    throw new Error(
      `Failed to get transactions for ${address} on ${family}: ${resp.status}-${resp.statusText}`,
    )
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
  value: coercedNumber,
})
const unspentUTXOsSchema = z.array(unspentUTXOSchema)

export const getUnspentUtxos = async (
  family: SUPPORTED_FAMILIES,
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
    throw new Error(
      `Failed to get unspent UTXOs for ${address} on ${family}: ${resp.status}-${resp.statusText}`,
    )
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

export const getNetworkFeeSatsPerByte = async (family: SUPPORTED_FAMILIES) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }
  const symbol = getChainName(family) === "bitcoin" ? "BTC" : "DOGE"
  const resp = await fetch(`https://api.tatum.io/v3/blockchain/fee/${symbol}`, {
    headers: {
      "x-api-key": config.apiKey,
    },
  })

  if (!resp.ok) {
    throw new Error(
      `Failed to get network fee on ${family}: ${resp.status}-${resp.statusText}`,
    )
  }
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
  family: SUPPORTED_FAMILIES,
  txData: string,
) => {
  const config = tatumConfig[family]
  if (!config.apiKey) {
    throw new Error(`API Key not found for ${family}`)
  }

  const chainName = getChainName(family)
  const body = JSON.stringify({ txData })
  const resp = await fetch(`https://api.tatum.io/v3/${chainName}/broadcast`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
    },
    body,
  })
  if (!resp.ok) {
    throw new Error(
      `Failed to broadcast transaction for ${family}: ${resp.status}-${resp.statusText}`,
    )
  }

  const parsedResp = transactionResponseSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    throw new Error(
      `Failed to parse broadcastTransaction on ${family} : ${parsedResp.error}}`,
    )
  }
  return parsedResp.data
}
