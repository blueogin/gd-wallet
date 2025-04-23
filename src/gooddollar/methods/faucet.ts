import type { BigNumberish } from "ethers/utils"

import { estimateTypeAndFees, getProvider } from "ethers-utils"

import { configureContracts } from "../config"
import { getConnectedFaucetContract } from "../contracts"
import { g$Api, postJson } from "../utils"
import { FUSE_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"

configureContracts(config.g$claim.contracts)

export const getDefaultMinGasAmount = (chainId: number): bigint =>
  BigInt(chainId === FUSE_CHAIN_ID ? "250000" : "450000")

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

const LAST_TOPPED_UTC_MS_KEY = (chainId: number) =>
  `goodDollarFaucetLastToppedUtcMs_${chainId}`

export const topWallet = async (
  chainId: number,
  address: string,
  gasLimit: bigint | undefined,
): Promise<"skipped" | "topped" | "error"> => {
  if (typeof localStorage === "undefined") {
    return "skipped"
  }

  try {
    //Throttle calls to once per 15min
    const lastToppedMs = localStorage.getItem(LAST_TOPPED_UTC_MS_KEY(chainId))
    if (lastToppedMs) {
      const nextTop = parseInt(lastToppedMs) + 1000 * 60 * 15
      if (Date.now() < nextTop) {
        return "skipped"
      }
    }

    const whitelisted = await canTop(chainId, address)
    if (!whitelisted) {
      return "skipped"
    }

    const provider = getProvider(chainId)
    const balance = await provider.getBalance(address)
    const toppingAmount = await getToppingAmount(chainId)
    const broadcastOptions = await estimateTypeAndFees(chainId)
    const minGas = gasLimit ?? getDefaultMinGasAmount(chainId)

    let threshold =
      minGas *
      (broadcastOptions.type === 0
        ? broadcastOptions.gasPrice
        : broadcastOptions.maxFeePerGas)

    if (toppingAmount) {
      const toppingThreshold = (toppingAmount as bigint) / BigInt(2)

      if (toppingThreshold > threshold) {
        threshold = toppingThreshold
      }
    }

    if (!balance || balance > threshold) {
      return "skipped"
    }

    localStorage.setItem(LAST_TOPPED_UTC_MS_KEY(chainId), Date.now().toString())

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
    localStorage.removeItem(LAST_TOPPED_UTC_MS_KEY(chainId))
  }
  return "error"
}
