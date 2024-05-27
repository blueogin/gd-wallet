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
  return childkey.privateKey.toString("hex")
}

export const getPrivateKeySession = async (
  masterSeed: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))

  const { Wallet } = await import("ethers/wallet")
  const evmPrivateKey = root
    .derive(DerivationPaths["EVM"])
    .privateKey.toString("hex")
  const evmWallet = new Wallet(evmPrivateKey)

  const dogePubKey = root
    .derive(DerivationPaths["DOGE"])
    .publicKey.toString("hex")

  const signer: ISigner = {
    EVM: {
      address: evmWallet.address,
      getAddress: evmWallet.getAddress,
      signTransaction: evmWallet.signTransaction,
      signMessage: evmWallet.signMessage,
    },
    DOGE: {
      address: dogePubKey,
    },
  }

  if (config.includeTestnetTokens) {
    const dogeTestnetPubKey = root
      .derive(DerivationPaths["DOGE_TESTNET"])
      .publicKey.toString("hex")

    signer.DOGE_TESTNET = {
      address: dogeTestnetPubKey,
    }
  }

  return {
    type: "PRIVATE_KEY",
    authProvider,
    userName,
    profileImage,
    signer,
    masterSeed,
  }
}
