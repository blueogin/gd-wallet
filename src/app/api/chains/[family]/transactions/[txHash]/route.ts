// /api/chains/{family}/transactions/[txHash]
import { throwIfQueryParamIsNull } from "@/app/api/utils/throwIfQueryParamIsNull"
import { SUPPORTED_FAMILIES } from "@/chain/provider/Bitcoin/types"
import { tatumConfig } from "@/configServerless"

export async function GET(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ family: SUPPORTED_FAMILIES; txHash: string }>
  },
) {
  try {
    const { family, txHash } = await params

    throwIfQueryParamIsNull({ txHash, family })

    const config = tatumConfig[family]
    if (!config.apiKey) throw new Error(`API Key not found for ${family}`)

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

    const result = (await resp.json()).result

    return Response.json(result)
  } catch (e: unknown) {
    console.error(e)
    return Response.json({ message: "Failed to process request", error: e })
  }
}
