import UBIScheme from "@gooddollar/goodprotocol/artifacts/abis/UBIScheme.min.json"
import { Contract } from "ethers"
import { MulticallWrapper } from "ethers-multicall-provider"
import { proxy, subscribe } from "valtio"
import { subscribeKey } from "valtio/utils"

import { configureContracts } from "../config"
import { getG$ContractAddress } from "../contracts/pool"
import { identityStore } from "./identityStore"
import { errorState, getTx, loadingState } from "./utils"
import { CELO_CHAIN_ID, FUSE_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { BroadcastRequest, encodeMethodCall, getProvider } from "@/ethers-utils"
import { sessionState } from "@/login/context/SessionContext/storage"
import {
  type ChainId,
  GOODDOLLAR_NETS,
} from "@/sections/GoodDollar/hooks/types"

const DAY_IN_MS = 1000 * 60 * 60 * 24

type ValidState = {
  isLoading: false
  isError: false

  paused: boolean
  hasClaimed: boolean
  lastClaimed: bigint
  dailyUbi: bigint
  dailyStats: {
    claimers: bigint
    claimAmount: bigint
  }
  dailyCyclePool: bigint

  nextClaim: number
} & (
  | {
      canClaim: true
      gasLimit: bigint
      getClaimTx: () => Promise<BroadcastRequest>
    }
  | {
      canClaim: false
    }
)

export type UBIState = typeof loadingState | typeof errorState | ValidState

configureContracts(config.g$claim.contracts)
export const claimUBIStore = proxy<Record<ChainId, UBIState>>({
  [FUSE_CHAIN_ID]: loadingState,
  [CELO_CHAIN_ID]: loadingState,
})

const refresh = async (chainId: ChainId, address: string | undefined) => {
  try {
    if (!address) {
      claimUBIStore[chainId] = errorState
      return
    }

    const identity = identityStore[chainId]
    if (identity.isLoading) {
      claimUBIStore[chainId] = loadingState
      return
    }
    if (identity.isError) {
      claimUBIStore[chainId] = errorState
      return
    }

    const provider = MulticallWrapper.wrap(getProvider(chainId))
    const contractAddress = getG$ContractAddress(chainId, "UBIScheme")
    const contract = new Contract(contractAddress, UBIScheme.abi, provider)

    const [
      paused,
      hasClaimed,
      lastClaimed,
      dailyUbi,
      currentDay,
      periodStart,
      [claimers, claimAmount],
      dailyCyclePool,
    ] = await Promise.all([
      // Devnet doesn't have paused funtion
      config.env === "production"
        ? contract.paused()
        : (Promise.resolve(false) as Promise<ValidState["paused"]>),
      contract.hasClaimed(address) as Promise<ValidState["hasClaimed"]>,
      contract.lastClaimed(address) as Promise<ValidState["lastClaimed"]>,
      contract.dailyUbi() as Promise<ValidState["dailyUbi"]>,
      contract.currentDay() as Promise<bigint>,
      contract.periodStart() as Promise<bigint>,
      contract.getDailyStats() as Promise<
        [
          ValidState["dailyStats"]["claimers"],
          ValidState["dailyStats"]["claimAmount"],
        ]
      >,
      contract.dailyCyclePool() as Promise<ValidState["dailyCyclePool"]>,
    ])

    const now = Date.now()

    const periodMs = Number(periodStart) * 1000
    const nextClaim =
      periodMs < now
        ? periodMs + (Number(currentDay) + 1) * DAY_IN_MS
        : periodMs

    if (identity.isWhitelisted && !paused && (!hasClaimed || now > nextClaim)) {
      const callData = await encodeMethodCall(contract, "claim", [])
      const { gasLimit, ...broadcastRequest } = await getTx(
        chainId,
        address,
        callData,
      )

      claimUBIStore[chainId] = {
        isLoading: false,
        isError: false,
        paused,
        hasClaimed: false,
        lastClaimed,
        dailyUbi,
        dailyStats: {
          claimers,
          claimAmount,
        },
        dailyCyclePool,

        nextClaim,

        canClaim: true,
        gasLimit,
        getClaimTx: async () => broadcastRequest,
      }
    } else {
      claimUBIStore[chainId] = {
        isLoading: false,
        isError: false,
        paused,
        hasClaimed,
        lastClaimed,
        dailyUbi,
        dailyStats: {
          claimers,
          claimAmount,
        },
        dailyCyclePool,

        nextClaim,

        canClaim: false,
      }
    }
  } catch (e) {
    console.error("refreshUbiStore", chainId, e)
    claimUBIStore[chainId] = errorState
  }
}

subscribeKey(claimUBIStore, FUSE_CHAIN_ID, () => {
  console.log("claimUBIStore", FUSE_CHAIN_ID, claimUBIStore[FUSE_CHAIN_ID])
})

subscribeKey(claimUBIStore, CELO_CHAIN_ID, () => {
  console.log("claimUBIStore", CELO_CHAIN_ID, claimUBIStore[CELO_CHAIN_ID])
})

export const refreshUbiStore = (chainId: ChainId | "all") => {
  const address = sessionState.addresses?.get("EVM")
  if (chainId === "all") {
    for (const chainId of GOODDOLLAR_NETS) {
      refresh(chainId, address)
    }
  } else {
    refresh(chainId, address)
  }
}

subscribeKey(sessionState, "addresses", () => {
  refreshUbiStore("all")
})

subscribe(identityStore, () => {
  refreshUbiStore("all")
})

setInterval(
  () => {
    refreshUbiStore("all")
  },
  5 * 60 * 1000,
)

refreshUbiStore("all")
