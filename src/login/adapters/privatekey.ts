import * as ecc from "@bitcoinerlab/secp256k1"
import { networks, type Psbt, payments } from "bitcoinjs-lib"
import ECPairFactory, { type ECPairInterface } from "ecpair"
import { derivePath, getPublicKey } from "ed25519-hd-key"
import { Wallet } from "ethers/wallet"
import { createKeyPairSignerFromBytes } from "gill"
import HDKey from "hdkey"

import { config } from "@/config"
import { DerivationPaths } from "@/utils/derivationPaths"

import type { ISigner, ISignerSession } from "../types"
import { dogeNetwork, dogeTestNetwork } from "./bitcoinNetworks"

const ED25519_ALGORITHM_IDENTIFIER = Object.freeze({ name: "Ed25519" })

const ECPair = ECPairFactory(ecc)
export const validator = (
  pubkey: Buffer,
  msghash: Buffer,
  signature: Buffer,
): boolean => ECPair.fromPublicKey(pubkey).verify(msghash, signature)

export const getPrivateKeyHex = (
  chainType: keyof ISigner,
  masterSeed: string,
): string => {
  return getPrivateKey(chainType, masterSeed).toString("hex")
}

const getPrivateKey = (
  chainType: keyof ISigner,
  masterSeed: string,
): Buffer<ArrayBufferLike> => {
  switch (chainType) {
    case "SOLANA":
    case "SOLANA_DEVNET":
      return derivePath(DerivationPaths[chainType], masterSeed).key
    default: {
      const root = HDKey.fromMasterSeed(Buffer.from(masterSeed))
      const childkey = root.derive(DerivationPaths[chainType])
      const { privateKey } = childkey
      if (!privateKey) {
        throw new Error(`Private key for ${chainType} could not be derived`)
      }
      return privateKey
    }
  }
}

const getBitcoinAddress = async (
  keyPair: ECPairInterface,
  network: networks.Network,
  type: "p2wpkh" | "p2pkh",
) => {
  //P2WPKH -> "Native Segwit"
  //P2PKH -> "Legacy"
  const { address } = payments[type]({
    pubkey: keyPair.publicKey,
    network,
  })
  if (!address) {
    throw new Error("Bitcoin address not found")
  }
  return address
}

const bitcoinSigner = async (keyPair: ECPairInterface, psbt: Psbt) => {
  await psbt.signAllInputsAsync(keyPair)
  const isValid = psbt.validateSignaturesOfAllInputs(validator)
  if (!isValid) {
    throw new Error("Signature validation failed")
  }
  psbt.finalizeAllInputs()
  return psbt.extractTransaction(true).toHex()
}

const hasEd25519Support = (async () => {
  try {
    await crypto.subtle.importKey(
      "raw",
      new Uint8Array(Array(32).fill(0)),
      ED25519_ALGORITHM_IDENTIFIER,
      false,
      [],
    )
    return true
  } catch (error) {
    if (error instanceof Error && error.name === "NotSupportedError") {
      return false
    }
    throw error
  }
})()

const createKeyPairSignerWithFallback = async (privateKey: Buffer) => {
  const secretKey = new Uint8Array(64)
  const publicKey = getPublicKey(privateKey, false)
  secretKey.set(privateKey)
  secretKey.set(publicKey, 32)

  const shouldPolyfill = !(await hasEd25519Support)
  if (shouldPolyfill) {
    console.log("Polyfilling ed25519 support for Solana")
    const { install } = await import("@solana/webcrypto-ed25519-polyfill")
    install()
  }
  return await createKeyPairSignerFromBytes(secretKey)
}

export const getPrivateKeySession = async (
  masterSeed: string,
  sessionOrigin: string,
  authProvider: string,
  userName?: string,
  profileImage?: string,
): Promise<ISignerSession> => {
  const evmPrivateKey = getPrivateKey("EVM", masterSeed)
  const evmWallet = new Wallet(evmPrivateKey.toString("hex"))
  const btcPrivKey = getPrivateKey("BTC", masterSeed)
  const btcKeyPair = ECPair.fromPrivateKey(btcPrivKey, {
    network: networks.bitcoin,
  })

  const dogePrivKey = getPrivateKey("DOGE", masterSeed)
  const dogeKeyPair = ECPair.fromPrivateKey(dogePrivKey, {
    network: dogeNetwork,
  })

  //Use ED25519 HD Key to derive Solana private key
  const solanaPrivKey = getPrivateKey("SOLANA", masterSeed)
  const solanaKeyPairSigner =
    await createKeyPairSignerWithFallback(solanaPrivKey)

  const signer: ISigner = {
    EVM: evmWallet,
    BTC: {
      address: await getBitcoinAddress(btcKeyPair, networks.bitcoin, "p2wpkh"),
      signPsbt: async (psbt: Psbt) => bitcoinSigner(btcKeyPair, psbt),
      publicKey: btcKeyPair.publicKey.toString("hex"),
    },
    DOGE: {
      address: await getBitcoinAddress(dogeKeyPair, dogeNetwork, "p2pkh"),
      signPsbt: async (psbt: Psbt) => bitcoinSigner(dogeKeyPair, psbt),
      publicKey: dogeKeyPair.publicKey.toString("hex"),
    },
    SOLANA: solanaKeyPairSigner,
  }

  if (config.includeTestnetTokens) {
    const btcTestnetPrivKey = getPrivateKey("BTC_TESTNET", masterSeed)
    const btcTestnetKeyPair = ECPair.fromPrivateKey(btcTestnetPrivKey, {
      network: networks.testnet,
    })

    signer.BTC_TESTNET = {
      address: await getBitcoinAddress(
        btcTestnetKeyPair,
        networks.testnet,
        "p2wpkh",
      ),
      signPsbt: async (psbt: Psbt) => bitcoinSigner(btcTestnetKeyPair, psbt),
      publicKey: btcTestnetKeyPair.publicKey.toString("hex"),
    }

    const dogeTestPrivKey = getPrivateKey("DOGE_TESTNET", masterSeed)
    const dogeTestKeyPair = ECPair.fromPrivateKey(dogeTestPrivKey, {
      network: dogeTestNetwork,
    })

    signer.DOGE_TESTNET = {
      publicKey: dogeTestKeyPair.publicKey.toString("hex"),
      address: await getBitcoinAddress(
        dogeTestKeyPair,
        dogeTestNetwork,
        "p2pkh",
      ),
      signPsbt: async (psbt: Psbt) => bitcoinSigner(dogeTestKeyPair, psbt),
    }

    const solanaTestPrivKey = getPrivateKey("SOLANA_DEVNET", masterSeed)
    const solanaTestKeyPairSigner =
      await createKeyPairSignerWithFallback(solanaTestPrivKey)
    signer.SOLANA_DEVNET = solanaTestKeyPairSigner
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
