"use server"

import { parseUnits } from "ethers"
import { z } from "zod"

import { SUPPORTED_FAMILIES } from "./types"
import { tatumConfig } from "@/configServerless"

const coercedNumber = z.preprocess((val) => {
  //Doge + DogeTestnet returns as string in whole units :/
  if (typeof val === "string") {
    return Number(parseUnits(val, 8))
  }
  return val
}, z.number())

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
