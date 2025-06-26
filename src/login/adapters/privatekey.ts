import * as ecc from "@bitcoin-js/tiny-secp256k1-asmjs"
import * as bitcoin from "bitcoinjs-lib"
import ECPairFactory, { ECPairInterface } from "ecpair"
import { derivePath, getPublicKey } from "ed25519-hd-key"
import { Wallet } from "ethers/wallet"
import {
  ReadonlyUint8Array,
  createKeyPairSignerFromBytes,
  getTransactionDecoder,
  getTransactionEncoder,
  signTransaction,
} from "gill"
import HDKey from "hdkey"

import type { ISigner, ISignerSession } from "../types"
import { dogeNetwork, dogeTestNetwork } from "./bitcoinNetworks"
import { config } from "@/config"
import { DerivationPaths } from "@/utils/derivationPaths"

const ED25519_ALGORITHM_IDENTIFIER = Object.freeze({ name: "Ed25519" })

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
  type: "p2wpkh" | "p2pkh",
) => {
  //P2WPKH -> "Native Segwit"
  //P2PKH -> "Legacy"
  const { address } = bitcoin.payments[type]({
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
  return psbt.extractTransaction(true).toHex()
}

const solanaSigner = async (
  keyPair: CryptoKeyPair,
  serializedTransaction: ReadonlyUint8Array,
) => {
  const deserializedTransaction = getTransactionDecoder().decode(
    serializedTransaction,
  )
  const signedTx = await signTransaction([keyPair], deserializedTransaction)
  return getTransactionEncoder().encode(signedTx)
}

const hasEd25519Support = async () => {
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
}

const createKeyPairSignerWithFallback = async (privateKey: Buffer) => {
  const secretKey = new Uint8Array(64)
  const publicKey = getPublicKey(privateKey, false)
  secretKey.set(privateKey)
  secretKey.set(publicKey, 32)

  const shouldPolyfill = !(await hasEd25519Support())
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

  const dogePrivKey = root.derive(DerivationPaths["DOGE"]).privateKey
  if (!dogePrivKey) {
    throw new Error("Could not derive Doge private key")
  }
  const dogeKeyPair = ECPair.fromPrivateKey(dogePrivKey, {
    network: dogeNetwork,
  })
  if (!dogeKeyPair) {
    throw new Error("Could not derive DOGE private key")
  }

  //Use ED25519 HD Key to derive Solana private key
  const solanaPrivKey = derivePath(DerivationPaths["SOLANA"], masterSeed).key

  const solanaKeyPairSigner =
    await createKeyPairSignerWithFallback(solanaPrivKey)

  const signer: ISigner = {
    EVM: evmWallet,
    BTC: {
      address: await getBitcoinAddress(
        btcKeyPair,
        bitcoin.networks.bitcoin,
        "p2wpkh",
      ),
      signPsbt: async (psbt: bitcoin.Psbt) => bitcoinSigner(btcKeyPair, psbt),
    },
    DOGE: {
      address: await getBitcoinAddress(dogeKeyPair, dogeNetwork, "p2pkh"),
      signPsbt: async (psbt: bitcoin.Psbt) => bitcoinSigner(dogeKeyPair, psbt),
    },
    SOLANA: {
      address: solanaKeyPairSigner.address,
      signTransaction: async (tx) =>
        solanaSigner(solanaKeyPairSigner.keyPair, tx),
    },
  }

  if (config.includeTestnetTokens) {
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
        "p2wpkh",
      ),
      signPsbt: async (psbt: bitcoin.Psbt) =>
        bitcoinSigner(btcTestnetKeyPair, psbt),
    }

    const dogeTestPrivKey = root.derive(
      DerivationPaths["DOGE_TESTNET"],
    ).privateKey
    if (!dogeTestPrivKey) {
      throw new Error("Could not derive Doge Testnet private key")
    }
    const dogeTestKeyPair = ECPair.fromPrivateKey(dogeTestPrivKey, {
      network: dogeTestNetwork,
    })
    if (!dogeTestKeyPair) {
      throw new Error("Could not derive DOGE_TESTNET private key")
    }

    signer.DOGE_TESTNET = {
      address: await getBitcoinAddress(
        dogeTestKeyPair,
        dogeTestNetwork,
        "p2pkh",
      ),
      signPsbt: async (psbt: bitcoin.Psbt) =>
        bitcoinSigner(dogeTestKeyPair, psbt),
    }
  }

  const solanaTestPrivKey = derivePath(
    DerivationPaths["SOLANA_DEVNET"],
    masterSeed,
  ).key
  const solanaDevnetKeyPairSigner =
    await createKeyPairSignerWithFallback(solanaTestPrivKey)
  signer.SOLANA_DEVNET = {
    address: solanaDevnetKeyPairSigner.address,
    signTransaction: async (tx) =>
      solanaSigner(solanaDevnetKeyPairSigner.keyPair, tx),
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
