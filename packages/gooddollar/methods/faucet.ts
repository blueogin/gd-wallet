import type { BigNumberish } from "ethers/utils"

import { FUSE, getProvider } from "ethers-utils"

import { getConnectedFaucetContract } from "../contracts"
import { g$Api, postJson } from "../utils"

export const getGasFee = (chainId: number): bigint =>
  BigInt(chainId === FUSE ? 11e9 : 5e9)

export const getMinGasAmount = (chainId: number): bigint =>
  BigInt(chainId === FUSE ? "250000" : "450000")

export const canTop = async (
  chainId: number,
  address: string,
): Promise<boolean> => {
  const contract = await getConnectedFaucetContract(chainId)

  return contract.canTop(address)
}

export const getToppingAmount = async (
  chainId: number,
): Promise<BigNumberish> => {
  const contract = await getConnectedFaucetContract(chainId)

  return contract.getToppingAmount()
}

const lastToppedMap = new Map<number, number>()

export const topWallet = async (
  chainId: number,
  address: string,
): Promise<"skipped" | "topped" | "error"> => {
  try {
    //Throttle call to once per 10min
    const lastTopped = lastToppedMap.get(chainId) ?? 0
    const now = Date.now()
    if (now < lastTopped + 1000 * 60 * 10) {
      return "skipped"
    }

    const whitelisted = await canTop(chainId, address)
    if (!whitelisted) {
      return "skipped"
    }

    const provider = await getProvider(chainId)
    const balance = await provider.getBalance(address)
    const toppingAmount = await getToppingAmount(chainId)
    let threshold: bigint = getGasFee(chainId) * getMinGasAmount(chainId)

    if (toppingAmount) {
      const toppingThreshold = (toppingAmount as bigint) / BigInt(2)

      if (toppingThreshold > threshold) {
        threshold = toppingThreshold
      }
    }

    if (!balance || balance > threshold) {
      return "skipped"
    }

    lastToppedMap.set(chainId, now)
    const result = await postJson(
      "/verify/topWallet",
      { chainId, account: address },
      g$Api(),
    )
    if (Number(result.ok) > 0) {
      return "topped"
    }
    console.error(`Failed to top wallet ${chainId} ${address}`, result)
  } catch (e) {
    console.error(`Failed to top wallet ${chainId} ${address}`, e)
  }
  return "error"
}
