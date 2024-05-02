import { getChainName, isNativeToken } from "ethers-utils"

const API_URL = "https://api.coingecko.com/api/v3/simple"

export async function getPriceUSD(
  chainId: number,
  address: string,
): Promise<string> {
  const chainName = getChainName(chainId).toLowerCase()

  if (isNativeToken(address)) {
    const resp = await fetch(
      API_URL + `/price?ids=${chainName}&vs_currencies=usd`,
    )

    if (resp.status >= 400) {
      throw Error(`coingecko request http error code: ${resp.status}`)
    }

    const {
      [chainName]: { usd },
    } = await resp.json()

    return usd
  } else {
    const lowerCaseAddress = address.toLowerCase()

    const resp = await fetch(
      API_URL +
        `/token_price/${chainName}` +
        `?contract_addresses=${lowerCaseAddress}&vs_currencies=usd`,
    )

    if (resp.status >= 400) {
      throw Error(`coingecko request http error code: ${resp.status}`)
    }

    const {
      [lowerCaseAddress]: { usd },
    } = await resp.json()

    return usd
  }
}
