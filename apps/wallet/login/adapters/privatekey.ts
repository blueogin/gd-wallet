import { ISignerSession } from "../types"

export const getPrivateKeySession = async (
  privateKey: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const { Wallet } = await import("ethers/wallet")

  return {
    type: "PRIVATE_KEY",
    authProvider,
    userName,
    profileImage,
    signer: new Wallet(privateKey),
    privateKey,
  }
}
