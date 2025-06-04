import { type BytesLike } from "ethers"
import type { Contract } from "ethers/contract"
import type { TransactionRequest } from "ethers/providers"
import { BigNumberish, FixedNumber, formatUnits } from "ethers/utils"

import { CELO_ADDRESS, ZERO_ADDRESS } from "./constants"
import { getProvider } from "./providers"
import type {
  BroadcastOptions,
  BroadcastRequest,
  BroadcastResult,
  EVMSigner,
  EncodedMethod,
} from "./types"
import {
  GD_DATASUFFIX,
  setDivviMarked,
  submitReferral,
} from "@/gooddollar/methods/divvi"

export { formatUnits }

export const encodeMethodCall = async (
  contract: Contract,
  method: string,
  args: unknown[],
): Promise<EncodedMethod> => {
  const contractAddress = await contract.getAddress()
  const data = contract.interface.encodeFunctionData(method, args)

  return { contractAddress, data }
}

const signTransaction = async (
  signer: EVMSigner,
  nonce: number,
  gasLimit: bigint,
  request: BroadcastRequest,
  options: BroadcastOptions,
): Promise<string> => {
  const txRequest: TransactionRequest = {
    ...request,
    ...options,
    gasLimit,
    nonce,
  }

  console.info("Signing Transaction", { txRequest })
  return await signer.signTransaction(txRequest)
}

export const sendTx = async (
  signer: EVMSigner,
  gasLimit: bigint,
  broadcastRequest: BroadcastRequest,
  broadcastOptions: BroadcastOptions,
): Promise<BroadcastResult> => {
  const from = signer.address
  const provider = getProvider(broadcastRequest.chainId)
  const nonce = await provider.getTransactionCount(from)

  const signedTx = await signTransaction(
    signer,
    nonce,
    gasLimit,
    broadcastRequest,
    broadcastOptions,
  )

  const txResponse = await provider.broadcastTransaction(signedTx)
  console.info("sendTx got response", { txResponse })

  const txReceipt = await txResponse.wait()
  // send marker to divvi and mark as done
  if (broadcastRequest.data?.includes(GD_DATASUFFIX) && txReceipt?.hash) {
    submitReferral({
      txHash: txReceipt.hash,
      chainId: broadcastRequest.chainId,
    })
      .then(async (_) => {
        console.info("divvi success", await _.json())
        setDivviMarked(broadcastRequest.chainId, signer.address)
      })
      .catch((error) => {
        console.error("divvi failed", { error })
      })
  }

  console.info("sendTx got receipt", { txReceipt })
  return { txResponse, txReceipt }
}

export const isNativeToken = (address?: string) =>
  !address ||
  [ZERO_ADDRESS, CELO_ADDRESS].some((tokenAddress) =>
    isSameAddress(address, tokenAddress),
  )

export const isSameAddress = (address1: string, address2: string): boolean =>
  0 === address1.localeCompare(address2, undefined, { sensitivity: "base" })

export const isAmountSafe = (
  amount: string | number,
  decimals?: number,
): boolean => {
  try {
    parseAmount(amount, decimals)
    return true
  } catch {
    return false
  }
}

const DEFAULT_DECIMALS = 36
const WIDTH = 256

/**
 * Throws if amount is not safe
 */
export const parseAmount = (
  amount: BigNumberish,
  decimals?: number,
  signed: boolean = false,
): FixedNumber => {
  if (decimals === undefined) {
    return FixedNumber.fromString(amount.toString(), {
      width: WIDTH,
      decimals: DEFAULT_DECIMALS,
      signed,
    })
  } else {
    return FixedNumber.fromValue(amount, decimals, {
      width: WIDTH,
      decimals: DEFAULT_DECIMALS,
      signed,
    })
  }
}

export const parseAmountWei = (
  amount: bigint,
  decimals: number,
  signed: boolean = false,
) => {
  return FixedNumber.fromValue(amount, decimals, {
    decimals,
    width: WIDTH,
    signed,
  }).toFormat({ decimals: DEFAULT_DECIMALS, width: WIDTH, signed })
}

/**
 * Throws if amount is not safe
 */
export const parseAmountBytes = (
  amount: BytesLike,
  decimals?: number,
  signed: boolean = false,
) => {
  return FixedNumber.fromBytes(amount, {
    decimals,
    width: WIDTH,
    signed,
  }).toFormat({ decimals: DEFAULT_DECIMALS, width: WIDTH, signed })
}
