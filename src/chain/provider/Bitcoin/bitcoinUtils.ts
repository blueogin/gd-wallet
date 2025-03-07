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
    throw new Error(`Failed to get balance for ${address}`)
  }
  const parsedResp = BalanceSchema.safeParse(await resp.json())
  if (!parsedResp.success) {
    console.log("Error parsing balance for", address, parsedResp.error)
    throw new Error(`Failed to parse balance for ${address}`)
  }

  return parsedResp.data
}
