import { type EncodedMethod, estimateGasLimit } from "@/ethers-utils"

export const loadingState = {
  isLoading: true,
} as const

export const errorState = {
  isLoading: false,
  isError: true,
} as const

export const getTx = async (
  chainId: number,
  fromAddress: string,
  callData: EncodedMethod,
) => {
  const { contractAddress, data } = callData

  const broadcastRequest = {
    chainId,
    to: contractAddress,
    data,
    value: BigInt(0),
  }

  const gasLimit = await estimateGasLimit(fromAddress, broadcastRequest)
  if (!gasLimit) {
    throw new Error("Failed to estimate gas limit")
  }

  return {
    chainId,
    to: contractAddress,
    data,
    gasLimit,
    value: BigInt(0),
  }
}
