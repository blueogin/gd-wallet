import type { AddressLike } from "ethers/address"

import { FUSE_CHAIN_ID } from "@/chain/chain-ids"

import { gasOverrides } from "./config"
import { getEthersProvider } from "./ethersProviders"
import type { BroadcastOptions, BroadcastRequest } from "./types"

const NATIVE_TRANSFER_GAS_LIMIT = BigInt(21000)

const getMin = (a: bigint | undefined | null, b: bigint | undefined | null) => {
  if (a && b) {
    return a < b ? a : b
  }
  if (a && !b) {
    return a
  }
  if (!a && b) {
    return b
  }
}

export const estimateTypeAndFees = async (
  chainId: number,
): Promise<BroadcastOptions> => {
  const provider = getEthersProvider(chainId)
  const gasOverride = gasOverrides[chainId]
  const { gasPrice, maxFeePerGas, maxPriorityFeePerGas } = await provider
    .getFeeData()
    .catch(() => {
      console.warn(`getFeeData failed on chain ${chainId}`, gasOverride)
      //Return null, such that the value can be picked from the gasOverrides, if any
      return { gasPrice: null, maxFeePerGas: null, maxPriorityFeePerGas: null }
    })

  if (gasOverride?.type === 0) {
    //If the estimated gas, is less than the override, use the estimated;
    const currentGasPrice = getMin(gasPrice, gasOverride.gasPrice)
    if (!currentGasPrice) {
      throw new Error("gasPrice not found!")
    }

    return {
      type: 0,
      gasPrice: currentGasPrice,
    }
  }

  const currentMaxFeePerGas = getMin(maxFeePerGas, gasOverride?.maxFeePerGas)
  if (!currentMaxFeePerGas) {
    throw new Error("maxFeePerGas not found!")
  }

  const currentMaxPriorityFeePerGas = getMin(
    maxPriorityFeePerGas,
    gasOverride?.maxPriorityFeePerGas,
  )
  if (!currentMaxPriorityFeePerGas) {
    throw new Error("maxPriorityFeePerGas not found!")
  }

  return {
    type: 2,
    maxFeePerGas: currentMaxFeePerGas,
    maxPriorityFeePerGas: currentMaxPriorityFeePerGas,
  }
}

export const estimateGasLimit = async (
  from: AddressLike,
  request: BroadcastRequest,
): Promise<bigint | null> => {
  const provider = getEthersProvider(request.chainId)
  try {
    const estimatedGas = await provider.estimateGas({ from, ...request })
    //If Fuse and not a simple native transfer, add 10% buffer
    if (
      request.chainId === FUSE_CHAIN_ID &&
      estimatedGas > NATIVE_TRANSFER_GAS_LIMIT
    ) {
      return (estimatedGas * BigInt(105)) / BigInt(100) //fuse sometimes underestimates gas, adding 5% buffer
    }
    return estimatedGas
  } catch (e) {
    console.warn(`estimateGas failed on chain ${request.chainId}`, e)
    return null
  }
}
