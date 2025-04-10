import { decodeBytes32String, encodeBytes32String } from "ethers"

import {
  getConnectedIdentityContract,
  getConnectedInvitesContract,
  getInvitesContract,
} from "../contracts"
import {
  EVMSigner,
  EncodedMethod,
  encodeMethodCall,
  estimateGasLimit,
  estimateTypeAndFees,
  sendTx,
} from "@/ethers-utils"

const getTx = async (
  chainId: number,
  fromAddress: string,
  callData: EncodedMethod,
) => {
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

export const mapArrayToUser = (arr: string[]) => ({
  invitedBy: arr[0],
  inviteCode: decodeBytes32String(arr[1]),
  bountyPaid: arr[2] === "true",
  level: arr[3],
  levelStarted: BigInt(arr[4]),
  totalApprovedInvites: BigInt(arr[5]),
  totalEarned: BigInt(arr[6]),
  joinedAt: BigInt(arr[7]),
  bountyAtJoin: BigInt(arr[8]),
})

export const getCollectBountyTx = async (
  chainId: number,
  fromAddress: string,
) => {
  const contract = await getInvitesContract(chainId)
  const callData = await encodeMethodCall(contract, "bountyFor", [fromAddress])
  return getTx(chainId, fromAddress, callData)
}

export const getJoinTx = async (
  chainId: number,
  fromAddress: string,
  myCode: string,
  inviterCode: string,
) => {
  const contract = await getInvitesContract(chainId)
  const callData = await encodeMethodCall(contract, "join", [
    encodeBytes32String(myCode),
    encodeBytes32String(inviterCode),
  ])
  return getTx(chainId, fromAddress, callData)
}

export const getUser = async (chainId: number, address: string) => {
  const contract = await getConnectedInvitesContract(chainId)
  const user = mapArrayToUser(await contract.users(address))
  return user
}

export const getInvitees = async (chainId: number, address: string) => {
  const contract = await getConnectedInvitesContract(chainId)
  const invitees = await contract.getInvitees(address)
  return invitees as string[]
}

export const getPendingInvitees = async (chainId: number, address: string) => {
  const contract = await getConnectedInvitesContract(chainId)
  const pendingInvitees = await contract.getPendingInvitees(address)
  return pendingInvitees as string[]
}

export const getBountyLevel = async (chainId: number, level: string) => {
  const contract = await getConnectedInvitesContract(chainId)
  const bountyLevel = await contract.levels(level)
  return bountyLevel[1] as bigint
}

export const canCollectBounty = async (chainId: number, address: string) => {
  const contract = await getConnectedInvitesContract(chainId)
  return (await contract.canCollectBountyFor(address)) as boolean
}

export const collectInviteBounty = async (
  chainId: number,
  signer: EVMSigner,
) => {
  const { gasLimit, ...broadcastRequest } = await getCollectBountyTx(
    chainId,
    signer.address,
  )
  const broadcastOptions = await estimateTypeAndFees(chainId)
  return sendTx(signer, gasLimit, broadcastRequest, broadcastOptions)
}

export const getWhitelistedOnChainOrDefault = async (
  chainId: number,
  address: string,
): Promise<number> => {
  const contract = await getConnectedIdentityContract(chainId)
  return contract.getWhitelistedOnChainId(address)
}

export const isInviteRewardActive = async (chainId: number) => {
  const contract = await getConnectedInvitesContract(chainId)
  return contract.active()
}

export const getInviterAddress = async (
  chainId: number,
  inviteCode: string,
): Promise<string> => {
  const contract = await getConnectedInvitesContract(chainId)
  const inviterCodeBytes32 = encodeBytes32String(inviteCode)
  return contract.codeToUser(inviterCodeBytes32)
}
