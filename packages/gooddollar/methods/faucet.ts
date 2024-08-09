import type { BigNumberish } from "ethers/utils"
import { throttle } from "lodash"

import { FUSE, getProvider } from "ethers-utils"

import { getConnectedFaucetContract } from "../contracts"
import { g$Api, postJson } from "../utils"

const throttledTopWallet = throttle(
  (chainId: number, account: string) =>
    postJson("/verify/topWallet", { chainId, account }, g$Api()),
  60000,
  { leading: true },
)

export const getGasFee = (chainId: number): bigint =>
  BigInt(chainId === FUSE ? 10e9 : 5e9)

export const getMinGasAmount = (chainId: number): bigint =>
  BigInt(chainId === FUSE ? "150000" : "250000")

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

export const topWallet = async (
  chainId: number,
  address: string,
): Promise<boolean> => {
  try {
    const whitelisted = await canTop(chainId, address)

    if (!whitelisted) {
      return false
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
      return false
    }

    const result = await throttledTopWallet(chainId, address)
    if (Number(result.ok) > 0) {
      return true
    }
    console.error(`Failed to top wallet ${chainId} ${address}`, result)
  } catch (e) {
    console.error(`Failed to top wallet ${chainId} ${address}`, e)
  }
  return false
}
