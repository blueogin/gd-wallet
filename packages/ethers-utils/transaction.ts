import { AddressLike } from "ethers/address"

import { FUSE } from "."
import { gasOverrides } from "./config"
import { getProvider } from "./providers"
import { BroadcastOptions, BroadcastRequest } from "./types"

export const estimateTypeAndFees = async (
  chainId: number,
): Promise<BroadcastOptions> => {
  const gasOverride = gasOverrides[chainId]
  if (gasOverride) {
    return gasOverride
  }

  const provider = await getProvider(chainId)

  const { gasPrice, maxFeePerGas, maxPriorityFeePerGas } =
    await provider.getFeeData()

  // FUSE uses LegacyTxs
  if (chainId === FUSE) {
    if (!gasPrice) {
      throw new Error("gasPrice not found!")
    }

    return {
      type: 0,
      gasPrice,
    }
  }

  if (!maxFeePerGas) {
    throw new Error("maxFeePerGas not found!")
  }

  if (!maxPriorityFeePerGas) {
    throw new Error("maxPriorityFeePerGas not found!")
  }

  return {
    type: 2,
    maxFeePerGas,
    maxPriorityFeePerGas,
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
