export async function getGoodDollarPrice(): Promise<string | undefined> {
  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=gooddollar&vs_currencies=usd",
    )
    if (!response.ok) {
      return undefined
    }
    const data = await response.json()
    const rawPrice = data.gooddollar?.usd
    if (typeof rawPrice !== "number" || isNaN(rawPrice)) {
      return undefined
    }
    return rawPrice.toString()
  } catch (e) {
    console.error("Failed to fetch GoodDollar price from CoinGecko:", e)
  }
  return undefined
}
