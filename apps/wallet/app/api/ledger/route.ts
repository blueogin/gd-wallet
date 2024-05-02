import { ledgerConfig } from "../../../configServerless"

// API Proxy
export async function GET(request: Request): Promise<Response> {
  const actions = ["txlist", "tokentx", "txlistinternal"]

  const { searchParams } = new URL(request.url)
  const chainId = Number(searchParams.get("chainId"))
  const address = searchParams.get("address")
  const action = String(searchParams.get("action"))

  if (!chainId || !address || !action || !actions.includes(action)) {
    return new Response("Missing or invalid parameters", { status: 400 })
  }

  const url = ledgerConfig[chainId].url
  const key = ledgerConfig[chainId].keys[action]

  if (!url) {
    return new Response("Invalid chainId", { status: 400 })
  }

  try {
    const res = await fetch(
      `${url}/api?module=account&action=${action}&address=${address}&sort=desc&apikey=${key}`,
      { next: { revalidate: 15 } },
    )

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`)
    }

    const data = await res.json()

    return new Response(JSON.stringify(data), { status: res.status })
  } catch (error) {
    console.error(error)
    return new Response("An error occurred while fetching data", {
      status: 500,
    })
  }
}
