import { type BytesLike } from "ethers"
import { isAddress } from "ethers/address"
import type { Contract } from "ethers/contract"
import type { Signer, TransactionRequest } from "ethers/providers"
import { BigNumberish, FixedNumber, formatUnits } from "ethers/utils"

import logger, { es6Name } from "logger"

import { CELO_ADDRESS, ETHEREUM, ZERO_ADDRESS } from "./constants"
import { getProvider } from "./providers"
import type {
  BroadcastOptions,
  BroadcastRequest,
  BroadcastResult,
  EncodedMethod,
} from "./types"

type ISigner = Pick<Signer, "getAddress" | "signTransaction">

const log = logger.child({ from: es6Name(import.meta.url) })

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
  signer: ISigner,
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

  log.info("Signing Transaction", { txRequest })
  return await signer.signTransaction(txRequest)
}

export const sendTx = async (
  signer: ISigner,
  gasLimit: bigint,
  broadcastRequest: BroadcastRequest,
  broadcastOptions: BroadcastOptions,
): Promise<BroadcastResult> => {
  const from = await signer.getAddress()
  const provider = await getProvider(broadcastRequest.chainId)
  const nonce = await provider.getTransactionCount(from)

  const signedTx = await signTransaction(
    signer,
    nonce,
    gasLimit,
    broadcastRequest,
    broadcastOptions,
  )

  const txResponse = await provider.broadcastTransaction(signedTx)
  log.info("sendTx got response", { txResponse })

  const txReceipt = await txResponse.wait()

  log.info("sendTx got receipt", { txReceipt })
  return { txResponse, txReceipt }
}

// TODO replace to just isAddress from ethers/address after migration from LiFi
export const isValidAddress = (address: string) => isAddress(address)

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
  } catch (e) {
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

export async function getAddressENSName(address: string) {
  try {
    const provider = await getProvider(ETHEREUM)
    const ensName = await provider.lookupAddress(address)
    return ensName ?? ""
  } catch (error) {
    return ""
  }
}

export const getENSAddress = async (ens: string) => {
  try {
    const provider = await getProvider(ETHEREUM)
    const address = await provider.resolveName(ens)
    return address ?? ""
  } catch (error) {
    return ""
  }
}
