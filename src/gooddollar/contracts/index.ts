import { type ContractFactory } from "ethers-utils"

import { getConnectedG$Contract, getG$Contract } from "./pool"
import { FUSE_CHAIN_ID } from "@/chain/chain-ids"

const getFaucetContractName = (chainId: number) =>
  chainId === FUSE_CHAIN_ID ? "FuseFaucet" : "Faucet"

export const getUBIContract: ContractFactory = async (chainId: number) =>
  getG$Contract(chainId, "UBIScheme")

export const getConnectedUBIContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, "UBIScheme")

export const getConnectedFaucetContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, getFaucetContractName(chainId))

export const getConnectedIdentityContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, "Identity")

export const getOneTimeRewardContract: ContractFactory = async (
  chainId: number,
) => getG$Contract(chainId, "OneTimeReward")

export const getConnectedOneTimeRewardContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, "OneTimeReward")

export const getInvitesContract: ContractFactory = async (chainId: number) =>
  getG$Contract(chainId, "Invites")

export const getConnectedInvitesContract: ContractFactory = async (
  chainId: number,
) => getConnectedG$Contract(chainId, "Invites")
