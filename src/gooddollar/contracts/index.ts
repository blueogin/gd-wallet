import { type ContractFactory } from "ethers-utils"

import { getConnectedG$Contract } from "./pool"
import { FUSE_CHAIN_ID } from "@/chain/chain-ids"

const getFaucetContractName = (chainId: number) =>
  chainId === FUSE_CHAIN_ID ? "FuseFaucet" : "Faucet"

export const getConnectedFaucetContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, getFaucetContractName(chainId))
