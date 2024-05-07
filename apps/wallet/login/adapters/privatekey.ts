import HDKey from "hdkey"

import { ISignerSession } from "../types"

export const getEvmPrivateKey = (masterSeed: string) => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))
  const path = "m/44'/60'/0'/0/1"
  const childkey = root.derive(path)
  return childkey.privateKey.toString("hex")
}

export const getPrivateKeySession = async (
  masterSeed: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const { Wallet } = await import("ethers/wallet")

  const privateKeyChild = getEvmPrivateKey(masterSeed)

  return {
    type: "PRIVATE_KEY",
    authProvider,
    userName,
    profileImage,
    signer: new Wallet(privateKeyChild),
    masterSeed,
  }
}
