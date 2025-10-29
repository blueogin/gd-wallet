import Faucet from "@gooddollar/goodprotocol/artifacts/abis/Faucet.min.json"
import { Contract } from "ethers"
import { MulticallWrapper } from "ethers-multicall-provider"

import { FUSE_CHAIN_ID, XDC_CHAIN_ID } from "@/chain/chain-ids"
import { config } from "@/config"
import {
  type BroadcastOptions,
  encodeMethodCall,
  getEthersProvider,
  sendTx,
} from "@/ethers-utils"
import type { EVMSigner } from "@/login/types"

import { configureContracts } from "../config"
import { getG$ContractAddress } from "../contracts/pool"
import { getTx } from "../stores/utils"
import type { ChainId } from "../types"
import { g$Api, postJson } from "../utils"

const LAST_TOPPED_UTC_MS_KEY = (chainId: number) =>
  `goodDollarFaucetLastToppedUtcMs_${chainId}`

configureContracts(config.g$claim.contracts)

export const topWallet = async (
  signer: EVMSigner,
  chainId: ChainId,
  broadcastOptions: BroadcastOptions,
): Promise<"skipped" | "error" | "topped_via_contract" | "topped_via_api"> => {
  if (typeof localStorage === "undefined") {
    return "skipped"
  }

  //Throttle calls to once per hour
  const lastToppedMs = localStorage.getItem(LAST_TOPPED_UTC_MS_KEY(chainId))
  if (lastToppedMs) {
    const nextTop = parseInt(lastToppedMs) + 1000 * 60 * 60
    if (Date.now() < nextTop) {
      return "skipped"
    }
  }

  const provider = 
    chainId === XDC_CHAIN_ID
        ? getEthersProvider(chainId)
        : MulticallWrapper.wrap(getEthersProvider(chainId))
  const contractAddress = getG$ContractAddress(
    chainId,
    chainId === FUSE_CHAIN_ID ? "FuseFaucet" : "Faucet",
  )
  const contract = new Contract(contractAddress, Faucet.abi, provider)

  const [balance, canTop, toppingAmount] = await Promise.all([
    provider.getBalance(signer.address),
    contract.canTop(signer.address) as Promise<boolean>,
    contract.getToppingAmount() as Promise<bigint>,
  ])

  if (canTop && balance < toppingAmount) {
    localStorage.setItem(LAST_TOPPED_UTC_MS_KEY(chainId), Date.now().toString())
    try {
      const callData = await encodeMethodCall(contract, "topWallet", [
        signer.address,
      ])
      const { gasLimit, ...broadcastRequest } = await getTx(
        chainId,
        signer.address,
        callData,
      )
      if (balance < gasLimit) {
        throw new Error("Not enough balance to pay for gas")
      }
      if (gasLimit > toppingAmount) {
        throw new Error("Gas limit exceeds topping amount")
      }
      await sendTx(signer, gasLimit, broadcastRequest, broadcastOptions)
      return "topped_via_contract"
    } catch {
      const result = await postJson(
        "/verify/topWallet",
        { chainId, account: signer.address },
        g$Api(),
      )
      if (Number(result.ok) > 0) {
        return "topped_via_api"
      }
      return "error"
    }
  }
  return "skipped"
}
