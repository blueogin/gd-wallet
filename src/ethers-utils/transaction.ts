import { AddressLike } from "ethers/address"

import { gasOverrides } from "./config"
import { getProvider } from "./providers"
import { BroadcastOptions, BroadcastRequest } from "./types"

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
  const provider = await getProvider(chainId)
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
  const provider = await getProvider(request.chainId)
  return provider.estimateGas({ from, ...request }).catch((e) => {
    console.warn(`estimateGas failed on chain ${request.chainId}`, e)
    return null
  })
}
