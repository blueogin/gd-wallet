"use client"

import Faucet from "@gooddollar/goodprotocol/artifacts/abis/Faucet.min.json"
import GoodDollar from "@gooddollar/goodprotocol/artifacts/abis/GoodDollar.min.json"
import Identity from "@gooddollar/goodprotocol/artifacts/abis/IdentityV2.min.json"
import UBIScheme from "@gooddollar/goodprotocol/artifacts/abis/UBIScheme.min.json"
import ContractsAddress from "@gooddollar/goodprotocol/releases/deployment.json"
import type { InterfaceAbi } from "ethers/abi"
import type { Contract } from "ethers/contract"

import { getConnectedContract, getContract } from "ethers-utils"

import { getContractsNetwork } from "../config"

const abis: Record<string, { abi: InterfaceAbi }> = {
  FuseFaucet: Faucet,
  UBIScheme,
  Identity,
  Faucet,
  GoodDollar,
}

export const getG$ContractAddress = (chainId: number, name: string): string => {
  const network = getContractsNetwork(chainId)
  const address = (ContractsAddress as Record<string, Record<string, unknown>>)[
    network
  ]?.[name] as string

  if (!address || !(name in abis)) {
    throw new Error(
      `Couldn't locale address or ABI artifact for '${name}' contract at chain ID '${chainId}'.`,
    )
  }

  return address
}

export const getConnectedG$Contract = async (
  chainId: number,
  name: string,
): Promise<Contract> => {
  const address = getG$ContractAddress(chainId, name)

  return getConnectedContract(chainId, address, abis[name].abi)
}

export const getG$Contract = async (
  chainId: number,
  name: string,
): Promise<Contract> => {
  const address = getG$ContractAddress(chainId, name)

  return getContract(address, abis[name].abi)
}
