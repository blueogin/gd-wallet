import Identity from "@gooddollar/goodprotocol/artifacts/abis/IdentityV2.min.json"
import { Contract } from "ethers"
import { MulticallWrapper } from "ethers-multicall-provider"
import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { configureContracts } from "../config"
import { getG$ContractAddress } from "../contracts/pool"
import { errorState, loadingState } from "./utils"
import { CELO_CHAIN_ID, FUSE_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import { getProvider } from "@/ethers-utils"
import { sessionState } from "@/login/context/SessionContext/storage"
import { ChainId, GOODDOLLAR_NETS } from "@/sections/GoodDollar/hooks/types"

type ValidState = {
  isLoading: false
  isError: false
  isWhitelisted: boolean
  whitelistedOnChainOrDefault: number
}

type IdentityState = typeof loadingState | typeof errorState | ValidState

configureContracts(config.g$claim.contracts)
export const identityStore = proxy<Record<ChainId, IdentityState>>({
  [FUSE_CHAIN_ID]: loadingState,
  [CELO_CHAIN_ID]: loadingState,
})

const refresh = async (chainId: ChainId, address: string | undefined) => {
  if (!address) {
    identityStore[chainId] = errorState
    return
  }
  identityStore[chainId] = loadingState
  try {
    const provider = MulticallWrapper.wrap(getProvider(chainId))
    const contractAddress = getG$ContractAddress(chainId, "Identity")
    const contract = new Contract(contractAddress, Identity.abi, provider)

    const [isWhitelisted, whitelistedOnChainOrDefault] = await Promise.all([
      contract.isWhitelisted(address) as Promise<ValidState["isWhitelisted"]>,
      contract.getWhitelistedOnChainId(address) as Promise<
        ValidState["whitelistedOnChainOrDefault"]
      >,
    ])
    identityStore[chainId] = {
      isLoading: false,
      isError: false,
      isWhitelisted,
      whitelistedOnChainOrDefault,
    }
  } catch (e) {
    console.log("IdentityStore error", e)
    identityStore[chainId] = errorState
  }
}

export const refreshIdentityStore = () => {
  const address = sessionState.addresses?.get("EVM")
  for (const chainId of GOODDOLLAR_NETS) {
    refresh(chainId, address)
  }
}

subscribeKey(sessionState, "addresses", () => {
  refreshIdentityStore()
})

refreshIdentityStore()
