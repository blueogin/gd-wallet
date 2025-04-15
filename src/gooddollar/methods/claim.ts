import { Contract } from "ethers"
import { memoize } from "lodash"

import {
  BroadcastRequest,
  BroadcastResult,
  EVMSigner,
  encodeMethodCall,
  estimateGasLimit,
  estimateTypeAndFees,
  sendTx,
} from "ethers-utils"

import { getContractsVersion } from "../config"
import {
  getConnectedOneTimeRewardContract,
  getOneTimeRewardContract,
} from "../contracts"
import { fetchJson, formatG$, g$Api } from "../utils"

const getAddressCacheKey = (address: string) =>
  `${address}_${getContractsVersion()}`

export const syncWhitelist = memoize(async (address: string) => {
  try {
    const res = await fetchJson(`/syncWhitelist/${address}`, g$Api())
    return res?.whitelisted
  } catch (e: unknown) {
    if (e instanceof Error) {
      console.log(`Failed to sync whitelist for ${address}: ${e.message}`)
    }

    syncWhitelist.cache.delete(getAddressCacheKey(address))
    return false
  }
}, getAddressCacheKey)

export const getWelcomeRewardTx = async (
  chainId: number,
  fromAddress: string,
  getContract: (chainId: number) => Promise<Contract>,
): Promise<BroadcastRequest & { gasLimit: bigint }> => {
  const contract = await getContract(chainId)
  const callData = await encodeMethodCall(contract, "claimReward", [
    fromAddress,
  ])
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

export const isOneTimeRewardActive = async (chainId: number) => {
  const contract = await getConnectedOneTimeRewardContract(chainId)
  return contract.checkActiveAndBalance()
}

export const hasClaimedOneTimeReward = async (
  chainId: number,
  address: string,
) => {
  const contract = await getConnectedOneTimeRewardContract(chainId)
  return contract.claimed(address)
}

export const checkCanClaimOneTimeReward = async (
  chainId: number,
  address: string,
) => {
  const contract = await getConnectedOneTimeRewardContract(chainId)
  return contract.checkCanClaimReward(address)
}

export const getOneTimeRewardAmount = async (chainId: number) => {
  const contract = await getConnectedOneTimeRewardContract(chainId)
  const amount = await contract.rewardAmount()
  return Number(formatG$(amount, chainId))
}

export const claimOneTimeReward = async (
  chainId: number,
  signer: EVMSigner,
): Promise<BroadcastResult> => {
  const { gasLimit, ...broadcastRequest } = await getWelcomeRewardTx(
    chainId,
    signer.address,
    getOneTimeRewardContract,
  )
  const broadcastOptions = await estimateTypeAndFees(chainId)

  return sendTx(signer, gasLimit, broadcastRequest, broadcastOptions)
}
