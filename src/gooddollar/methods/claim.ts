import { Contract, encodeBytes32String } from "ethers"
import type { BigNumberish } from "ethers/utils"
import { max, memoize } from "lodash"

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
  getConnectedIdentityContract,
  getConnectedInvitesContract,
  getConnectedOneTimeRewardContract,
  getConnectedUBIContract,
  getOneTimeRewardContract,
  getUBIContract,
} from "../contracts"
import type { ClaimStats } from "../types"
import { fetchJson, formatG$, g$Api } from "../utils"

const getG$Format = memoize(
  (chainId: number) =>
    (amount: BigNumberish): number =>
      Number(formatG$(amount, chainId)),
)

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

export const isWhitelisted = async (
  chainId: number,
  address: string,
): Promise<boolean> => {
  const contract = await getConnectedIdentityContract(chainId)
  return contract.isWhitelisted(address)
}

export const hasClaimed = async (
  chainId: number,
  address: string,
): Promise<boolean> => {
  const contract = await getConnectedUBIContract(chainId)

  return contract.hasClaimed(address)
}

export const dailyUbi = async (chainId: number): Promise<number> => {
  const contract = await getConnectedUBIContract(chainId)
  const ubi = await contract.dailyUbi()

  return getG$Format(chainId)(ubi)
}

export const getTx = async (
  chainId: number,
  fromAddress: string,
  getContract: (chainId: number) => Promise<Contract>,
  method: "claim" | "claimReward",
): Promise<BroadcastRequest & { gasLimit: bigint }> => {
  const contract = await getContract(chainId)
  const callData = await encodeMethodCall(
    contract,
    method,
    method === "claimReward" ? [fromAddress] : [],
  )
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

export const claim = async (
  chainId: number,
  signer: EVMSigner,
): Promise<BroadcastResult> => {
  const { gasLimit, ...broadcastRequest } = await getTx(
    chainId,
    signer.address,
    getUBIContract,
    "claim",
  )
  const broadcastOptions = await estimateTypeAndFees(chainId)

  return sendTx(signer, gasLimit, broadcastRequest, broadcastOptions)
}

export const getClaimStats = async (chainId: number): Promise<ClaimStats> => {
  const contract = await getConnectedUBIContract(chainId)

  const [currentDay, activeClaimers, distribution, [claimers, claimAmount]] =
    await Promise.all([
      contract.currentDay(),
      contract.activeUsersCount().catch(() => null), // throws on CELO, so will be calculated from claimers + prevDayClaimers
      contract.dailyCyclePool(),
      contract.getDailyStats(),
    ])

  const prevDayClaimers = await contract.getClaimerCount(Number(currentDay) - 1)
  const format = getG$Format(chainId)

  return {
    claimers: Number(claimers),
    claimAmount: format(claimAmount),
    distribution: format(distribution),
    activeClaimers: max(
      [activeClaimers ?? 0, claimers, prevDayClaimers].map(Number),
    ) as number,
  }
}

const DAY_IN_MS = 1000 * 60 * 60 * 24
export const getNextClaim = async (chainId: number) => {
  const contract = await getConnectedUBIContract(chainId)

  const [periodStart, currentDay] = await Promise.all([
    contract.periodStart(),
    contract.currentDay(),
  ]).then((results) => results.map(Number))

  const periodMs = periodStart * 1000
  const ts =
    periodMs < Date.now() ? periodMs + (currentDay + 1) * DAY_IN_MS : periodMs
  return new Date(ts)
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
  return getG$Format(chainId)(amount)
}

export const claimOneTimeReward = async (
  chainId: number,
  signer: EVMSigner,
): Promise<BroadcastResult> => {
  const { gasLimit, ...broadcastRequest } = await getTx(
    chainId,
    signer.address,
    getOneTimeRewardContract,
    "claimReward",
  )
  const broadcastOptions = await estimateTypeAndFees(chainId)

  return sendTx(signer, gasLimit, broadcastRequest, broadcastOptions)
}

export const isInviteRewardActive = async (chainId: number) => {
  const contract = await getConnectedInvitesContract(chainId)
  return contract.active()
}

export const getInviterAddress = async (
  chainId: number,
  inviteCode: string,
) => {
  const contract = await getConnectedInvitesContract(chainId)
  const inviterCodeBytes32 = encodeBytes32String(inviteCode)
  return contract.codeToUser(inviterCodeBytes32)
}
