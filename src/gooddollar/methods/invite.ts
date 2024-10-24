import { toUtf8String } from "ethers"

import { getConnectedInvitesContract } from "../contracts"

export const mapArrayToUser = (arr: string[]) => ({
  invitedBy: arr[0],
  inviteCode: toUtf8String(arr[1] || "0x"),
  bountyPaid: arr[2] === "true",
  level: arr[3],
  levelStarted: BigInt(arr[4]),
  totalApprovedInvites: BigInt(arr[5]),
  totalEarned: BigInt(arr[6]),
  joinedAt: BigInt(arr[7]),
  bountyAtJoin: BigInt(arr[8]),
})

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
