import type { Signer } from "ethers/providers"
import type { BigNumberish } from "ethers/utils"
import { max, memoize } from "lodash"
import { DateTime } from "luxon"

import {
  BroadcastRequest,
  BroadcastResult,
  CELO,
  FUSE,
  encodeMethodCall,
  estimateGasLimit,
  estimateTypeAndFees,
  sendTx,
} from "ethers-utils"
import logger, { es6Name } from "logger"

import { getContractsVersion } from "../config"
import {
  getConnectedIdentityContract,
  getConnectedUBIContract,
  getUBIContract,
} from "../contracts"
import type { ClaimStats } from "../types"
import { fetchJson, formatG$, g$Api } from "../utils"

type ISigner = Pick<Signer, "getAddress" | "signTransaction">

const log = logger.child({ from: es6Name(import.meta.url) })

const getG$Format = memoize(
  (chainId: number) =>
    (amount: BigNumberish): number =>
      Number(formatG$(amount, chainId)),
)

const getAddressCacheKey = (address: string) =>
  `${address}_${getContractsVersion()}`

const whitelistSync = memoize(async (address: string) => {
  try {
    await fetchJson(`/syncWhitelist/${address}`, g$Api())
    return true
  } catch {
    whitelistSync.cache.delete(getAddressCacheKey(address))
    return false
  }
}, getAddressCacheKey)

export const isWhitelistedAtChain = async (
  address: string,
  chainId: number,
): Promise<boolean> => {
  const contract = await getConnectedIdentityContract(chainId)

  return contract.isWhitelisted(address)
}

// Has side-effects, see "whitelistSync"
export const isWhitelisted = async (
  address: string,
  onGetStatus: (chainId: number, status: boolean) => unknown,
): Promise<boolean> => {
  const [fuseWhitelisted, celoWhitelisted] = await Promise.all(
    [FUSE, CELO].map(async (chainId) => {
      const result = await isWhitelistedAtChain(address, chainId)

      onGetStatus(chainId, result)
      return result
    }),
  )

  if (fuseWhitelisted && !celoWhitelisted) {
    return whitelistSync(address)
  }

  return fuseWhitelisted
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

export const claim = async (
  chainId: number,
  signer: ISigner,
): Promise<BroadcastResult> => {
  const contract = await getUBIContract(chainId)
  const callData = await encodeMethodCall(contract, "claim", [])
  const { contractAddress, data } = callData
  const broadcastRequest: BroadcastRequest = {
    chainId,
    to: contractAddress,
    data,
    value: BigInt(0),
  }
  const from = await signer.getAddress()
  const gasLimit = await estimateGasLimit(from, broadcastRequest)
  if (!gasLimit) {
    throw new Error("Failed to estimate gas limit")
  }

  const broadcastOptions = await estimateTypeAndFees(chainId)

  log.info("claim got data", { chainId, ...callData })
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

export const getNextClaim = async (chainId: number) => {
  const contract = await getConnectedUBIContract(chainId)

  const [periodStart, currentDay] = await Promise.all([
    contract.periodStart(),
    contract.currentDay(),
  ]).then((results) => results.map(Number))

  const [period, now] = [DateTime.fromSeconds(periodStart), DateTime.now()].map(
    (ts) => ts.setZone("utc"),
  )

  const startRef = period < now ? period.plus({ days: currentDay + 1 }) : period

  return startRef.toJSDate()
}
