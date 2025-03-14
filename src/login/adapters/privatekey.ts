import * as ecc from "@bitcoin-js/tiny-secp256k1-asmjs"
import * as bitcoin from "bitcoinjs-lib"
import ECPairFactory, { ECPairInterface } from "ecpair"
import { Wallet } from "ethers/wallet"
import HDKey from "hdkey"

import type { ISigner, ISignerSession } from "../types"
import { config } from "@/config"
import { DerivationPaths } from "@/utils/derivationPaths"

const ECPair = ECPairFactory(ecc)
export const validator = (
  pubkey: Buffer,
  msghash: Buffer,
  signature: Buffer,
): boolean => ECPair.fromPublicKey(pubkey).verify(msghash, signature)

export const getPrivateKey = (chainType: keyof ISigner, masterSeed: string) => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))
  const childkey = root.derive(DerivationPaths[chainType])
  const { privateKey } = childkey
  if (!privateKey) {
    throw new Error("Private key not found")
  }
  return privateKey.toString("hex")
}

const getBitcoinAddress = async (
  keyPair: ECPairInterface,
  network: bitcoin.networks.Network,
) => {
  //P2WPKH -> "Native Segwit"
  const { address } = bitcoin.payments.p2wpkh({
    pubkey: keyPair.publicKey,
    network,
  })
  if (!address) {
    throw new Error("Bitcoin address not found")
  }
  return address
}

const bitcoinSigner = async (keyPair: ECPairInterface, psbt: bitcoin.Psbt) => {
  await psbt.signAllInputsAsync(keyPair)
  const isValid = psbt.validateSignaturesOfAllInputs(validator)
  if (!isValid) {
    throw new Error("Signature validation failed")
  }
  psbt.finalizeAllInputs()
  return psbt.extractTransaction()
}

export const getPrivateKeySession = async (
  masterSeed: string,
  sessionOrigin: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))

  const evmPrivateKey = root
    .derive(DerivationPaths["EVM"])
    .privateKey?.toString("hex")
  if (!evmPrivateKey) {
    throw new Error("Could not derive EVM private key")
  }

  const evmWallet = new Wallet(evmPrivateKey)
  const btcPrivKey = root.derive(DerivationPaths["BTC"]).privateKey
  if (!btcPrivKey) {
    throw new Error("Could not derive BTC private key")
  }
  const btcKeyPair = ECPair.fromPrivateKey(btcPrivKey, {
    network: bitcoin.networks.bitcoin,
  })

  const signer: ISigner = {
    EVM: evmWallet,
    BTC: {
      address: await getBitcoinAddress(btcKeyPair, bitcoin.networks.bitcoin),
      signPsbt: async (psbt: bitcoin.Psbt) => bitcoinSigner(btcKeyPair, psbt),
    },
  }

  if (config.includeTestnetTokens) {
    const dogePubKey = root
      .derive(DerivationPaths["DOGE"])
      .publicKey?.toString("hex")

    if (!dogePubKey) {
      throw new Error("Could not derive Doge public key")
    }
    signer.DOGE = {
      address: dogePubKey,
    }

    const btcTestnetPrivKey = root.derive(
      DerivationPaths["BTC_TESTNET"],
    ).privateKey
    if (!btcTestnetPrivKey) {
      throw new Error("Could not derive BTC Testnet private key")
    }

    const btcTestnetKeyPair = ECPair.fromPrivateKey(btcTestnetPrivKey, {
      network: bitcoin.networks.testnet,
    })

    signer.BTC_TESTNET = {
      address: await getBitcoinAddress(
        btcTestnetKeyPair,
        bitcoin.networks.testnet,
      ),
      signPsbt: async (psbt: bitcoin.Psbt) =>
        bitcoinSigner(btcTestnetKeyPair, psbt),
    }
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
