import HDKey from "hdkey"

import { ISigner, ISignerSession, SupportedChainTypes } from "../types"
import { config } from "@/config"
import { DerivationPaths } from "@/utils/derivationPaths"

export const getPrivateKey = (
  chainType: SupportedChainTypes,
  masterSeed: string,
) => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))
  const childkey = root.derive(DerivationPaths[chainType])
  const { privateKey } = childkey
  if (!privateKey) {
    throw new Error("Private key not found")
  }
  return privateKey.toString("hex")
}

export const getPrivateKeySession = async (
  masterSeed: string,
  sessionOrigin: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))

  const { Wallet } = await import("ethers/wallet")
  const evmPrivateKey = root
    .derive(DerivationPaths["EVM"])
    .privateKey?.toString("hex")
  if (!evmPrivateKey) {
    throw new Error("Could not derive EVM private key")
  }

  const evmWallet = new Wallet(evmPrivateKey)
  const dogePubKey = root
    .derive(DerivationPaths["DOGE"])
    .publicKey?.toString("hex")

  if (!dogePubKey) {
    throw new Error("Could not derive Doge public key")
  }

  const signer: ISigner = {
    EVM: evmWallet,
    DOGE: {
      address: dogePubKey,
    },
  }

  if (config.includeTestnetTokens) {
    const dogeTestnetPubKey = root
      .derive(DerivationPaths["DOGE_TESTNET"])
      .publicKey?.toString("hex")

    if (!dogeTestnetPubKey) {
      throw new Error("Could not derive Doge public key")
    }
    signer.DOGE_TESTNET = {
      address: dogeTestnetPubKey,
    }
  }

  return {
    type: "PRIVATE_KEY",
    sessionOrigin,
    authProvider,
    userName,
    profileImage,
    signer,
    masterSeed,
  }
}
