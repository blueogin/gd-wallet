import retry from "async-retry"

import { NormalizedAddressMap } from "../NormalizedAddressMap"

type TokenBalance = {
  contractAddress: string
} & (
  | {
      error: string
    }
  | {
      tokenBalance: string
    }
)

// TODO: Create zod schema parsing,
//       as errors can arrise response without being http errors.
//       See API reference
async function getTokenBalancesInternal(
  rpcUrl: string,
  address: string,
): Promise<TokenBalance[]> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  const options = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "alchemy_getTokenBalances",
      params: [address],
    }),
    signal: controller.signal,
  }

  try {
    // Create a function to fetch with retries
    const resp = await retry(
      async () => {
        // Make the API request
        const response = await fetch(rpcUrl, options)
        if (response.status > 500) {
          throw new Error("Server error. Retrying...")
        }
        if (response.status === 429) {
          throw new Error("Rate Limit. Retrying...")
        }
        //don't retry other errors or if the response is ok
        return response
      },
      {
        retries: 3, // Number of retries before giving up
        factor: 2, // Exponential factor
        minTimeout: 500, // Minimum wait time before retrying
        maxTimeout: 4000, // Maximum wait time before retrying
        randomize: true, // Randomize the wait time
      },
    )

    if (!resp.ok) {
      throw Error(`alchemy request http error code: ${resp.status}`)
    }

    const {
      result: { tokenBalances },
    } = await resp.json()

    return tokenBalances as TokenBalance[]
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

type Address = string
export async function getTokenBalances(
  rpcUrl: string,
  address: string,
): Promise<Map<Address, string>> {
  const balances = new NormalizedAddressMap<Address, string>()
  for (const balance of await getTokenBalancesInternal(rpcUrl, address)) {
    if ("error" in balance) {
      console.error(
        `error getting alchemy balance for contract ${address}`,
        balance.error,
      )
      continue
    }

    if (BigInt(balance.tokenBalance) > 0) {
      balances.set(balance.contractAddress, balance.tokenBalance)
    }
  }

  return balances
}
