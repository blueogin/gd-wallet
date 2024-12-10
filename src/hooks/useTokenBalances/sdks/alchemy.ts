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
  const options = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "alchemy_getTokenBalances",
      params: [address],
    }),
    signal: AbortSignal.timeout(10000),
  }

  const resp = await fetch(rpcUrl, options)
  if (resp.status >= 400) {
    throw Error(`alchemy request http error code: ${resp.status}`)
  }

  const {
    result: { tokenBalances },
  } = await resp.json()

  return tokenBalances as TokenBalance[]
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
