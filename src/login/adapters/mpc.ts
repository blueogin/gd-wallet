import * as ecc from "@bitcoinerlab/secp256k1"
import * as bitcoin from "bitcoinjs-lib"
import {
  bitcoin as bitcoinParams,
  testnet as testnetParams,
} from "bitcoinjs-lib/src/networks"
import type { ValidateSigFunction } from "bitcoinjs-lib/src/psbt"
import ECPairFactory from "ecpair"
import {
  type BytesLike,
  ethers,
  type TransactionLike,
  type TypedDataDomain,
  type TypedDataField,
} from "ethers"
import {
  assertIsSignature,
  address as createAddress,
  getBase16Decoder,
  getBase16Encoder,
  getBase58Decoder,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getUtf8Decoder,
  type SignableMessage,
  type SignatureDictionary,
  type Transaction,
} from "gill"

import type { ISignerSession } from "../types"
import { dogeNetwork, dogeTestNetwork } from "./bitcoinNetworks"

const MPC_APP_DOMAIN = "https://sign.goodwallet.dev"

type MpcWallet = {
  type: "MPC_WALLET"
  name: string
  picture: string
  addresses: {
    EVM: string
    BTC: string
    DOGE: string
    BTC_TESTNET?: string
    DOGE_TESTNET?: string
    SOLANA?: string
    SOLANA_DEVNET?: string
  }
}

export const getMPCSession = async (): Promise<ISignerSession> => {
  const authResult = await new Promise<MpcWallet>((resolve, reject) => {
    const listenAuth = (e: MessageEvent) => {
      if (typeof e.data === "object" && e.data.type === "MPC_WALLET") {
        resolve(e.data)
        window.removeEventListener("message", listenAuth)
      }
    }
    window.addEventListener("message", listenAuth)
    const popup = window.open(
      MPC_APP_DOMAIN + "/auth",
      "mpc",
      "width=400,height=600",
    )
    if (popup === null) {
      reject("failed to open popup, might be blocked by browser")
      window.removeEventListener("message", listenAuth)
      return
    }
    const interval = setInterval(() => {
      if (popup.closed) {
        clearInterval(interval)
        reject("popup closed without logging in")
        window.removeEventListener("message", listenAuth)
      }
    }, 500)
  })

  const ECPair = ECPairFactory(ecc)
  const validator = (
    pubkey: Buffer,
    msghash: Buffer,
    signature: Buffer,
  ): boolean => {
    return ECPair.fromPublicKey(pubkey).verify(msghash, signature)
  }

  // Required chains
  const btcPair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.BTC, "hex"),
  )
  const dogePair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.DOGE, "hex"),
  )
  const evmAddress = ethers.computeAddress("0x" + authResult.addresses.EVM)

  const btcAddress = bitcoin.payments.p2wpkh({
    pubkey: btcPair.publicKey,
    network: bitcoinParams,
  }).address
  if (!btcAddress) {
    throw new Error("Bitcoin address not found")
  }

  const dogeAddress = bitcoin.payments.p2pkh({
    pubkey: dogePair.publicKey,
    network: dogeNetwork,
  }).address
  if (!dogeAddress) {
    throw new Error("DOGE address not found")
  }

  // Build base ret object with required chains only (EVM, BTC, DOGE)
  const ret: ISignerSession = {
    type: "MPC",
    userName: authResult.name,
    profileImage: authResult.picture,
    signer: {
      EVM: createEVMSigner(evmAddress),
      BTC: {
        address: btcAddress,
        signPsbt: (psbt) => {
          return signPsbt("bitcoin", validator, btcPair.publicKey, psbt)
        },
        publicKey: btcPair.publicKey.toString("hex"),
      },
      DOGE: {
        address: dogeAddress,
        publicKey: dogePair.publicKey.toString("hex"),
        signPsbt: async (psbt) => {
          return signPsbt("doge", validator, dogePair.publicKey, psbt)
        },
      },
    },
    sessionOrigin: "google",
  }

  // Conditionally add optional chains
  if (authResult.addresses.BTC_TESTNET) {
    const btcTestnetPair = ECPair.fromPublicKey(
      Buffer.from(authResult.addresses.BTC_TESTNET, "hex"),
    )
    const btcTestnetAddress = bitcoin.payments.p2wpkh({
      pubkey: btcTestnetPair.publicKey,
      network: testnetParams,
    }).address
    if (!btcTestnetAddress) {
      throw new Error("Bitcoin testnet address not found")
    }
    ret.signer.BTC_TESTNET = {
      address: btcTestnetAddress,
      publicKey: btcTestnetPair.publicKey.toString("hex"),
      signPsbt: async (psbt) => {
        return signPsbt(
          "bitcoin_testnet",
          validator,
          btcTestnetPair.publicKey,
          psbt,
        )
      },
    }
  }

  if (authResult.addresses.DOGE_TESTNET) {
    const dogeTestnetPair = ECPair.fromPublicKey(
      Buffer.from(authResult.addresses.DOGE_TESTNET, "hex"),
    )
    const dogeTestnetAddress = bitcoin.payments.p2pkh({
      pubkey: dogeTestnetPair.publicKey,
      network: dogeTestNetwork,
    }).address
    if (!dogeTestnetAddress) {
      throw new Error("DOGE testnet address not found")
    }
    ret.signer.DOGE_TESTNET = {
      address: dogeTestnetAddress,
      publicKey: dogeTestnetPair.publicKey.toString("hex"),
      signPsbt: async (psbt) => {
        return signPsbt(
          "doge_testnet",
          validator,
          dogeTestnetPair.publicKey,
          psbt,
        )
      },
    }
  }

  if (authResult.addresses.SOLANA) {
    ret.signer.SOLANA = createSolanaSigner(
      "solana",
      authResult.addresses.SOLANA,
    )
  }

  if (authResult.addresses.SOLANA_DEVNET) {
    ret.signer.SOLANA_DEVNET = createSolanaSigner(
      "solana_devnet",
      authResult.addresses.SOLANA_DEVNET,
    )
  }

  return ret
}

function createEVMSigner(evmAddress: string) {
  const sign = async (
    params: { rlp: string } | { message: string } | { data: string },
  ): Promise<string> => {
    const [signature] = await submitTransaction("evm", params)
    if (!signature || signature.type !== "ecdsa")
      throw new Error("Invalid signature")

    // Backend returns r, s without "0x" prefix - add it for ethers
    return ethers.Signature.from({
      r: "0x" + signature.r,
      s: "0x" + signature.s,
      v: signature.v,
    }).serialized
  }

  const signTransaction = async (tx: TransactionLike<string>) => {
    const ethersTx = ethers.Transaction.from(tx)
    // Backend expects RLP hex without "0x" prefix
    ethersTx.signature = await sign({
      rlp: ethersTx.unsignedSerialized.slice(2),
    })
    return ethersTx.serialized
  }

  const signMessage = async (message: BytesLike) =>
    // Backend expects message bytes as hex without "0x" prefix
    sign({ message: ethers.hexlify(ethers.getBytes(message)).slice(2) })

  const signTypedData = async (
    domain: TypedDataDomain,
    types: Record<string, TypedDataField[]>,
    value: Record<string, unknown>,
  ) =>
    // Backend expects JSON with EIP712Domain and primaryType (getPayload adds them)
    sign({
      data: JSON.stringify(
        ethers.TypedDataEncoder.getPayload(domain, types, value),
      ),
    })

  return { address: evmAddress, signTransaction, signMessage, signTypedData }
}

function createSolanaSigner(chainName: string, hexPubkey: string) {
  // Cache encoder/decoder instances (they're not cached by Gill)
  const base16Encoder = getBase16Encoder()
  const base16Decoder = getBase16Decoder()
  const base58Decoder = getBase58Decoder()
  const base64Encoder = getBase64Encoder()
  const utf8Decoder = getUtf8Decoder()

  const address = createAddress(
    base58Decoder.decode(base16Encoder.encode(hexPubkey)),
  )

  const sign = async (
    params: { message: string } | { transaction: string },
  ): Promise<SignatureDictionary> => {
    const [signature] = await submitTransaction(chainName, params)
    if (signature?.type !== "ed25519")
      throw new Error("Faulty Ed25519 signature received from MPC service")

    const signatureBytes = base16Encoder.encode(signature.sig)
    const base58Sig = base58Decoder.decode(signatureBytes)
    assertIsSignature(base58Sig)

    return {
      [address]: signatureBytes,
    } as SignatureDictionary
  }

  const signMessages = (messages: readonly SignableMessage[]) =>
    Promise.all(
      messages.map((msg) => sign({ message: utf8Decoder.decode(msg.content) })),
    )

  const signTransactions = (transactions: readonly Transaction[]) =>
    Promise.all(
      transactions.map((tx) =>
        sign({
          transaction: base16Decoder.decode(
            base64Encoder.encode(getBase64EncodedWireTransaction(tx)),
          ),
        }),
      ),
    )

  return { address, signMessages, signTransactions }
}

async function signPsbt(
  chainName: string,
  validator: ValidateSigFunction,
  publicKey: Buffer,
  psbt: bitcoin.Psbt,
) {
  const params = { psbt: psbt.toHex() }
  const signatures = await submitTransaction(chainName, params)

  let index = 0
  for (const sig of signatures) {
    if (sig.type !== "ecdsa") {
      throw new Error("incorrect signature curve")
    }
    const der = Buffer.from(sig.der, "hex")
    const hashTypeBuffer = Buffer.allocUnsafe(1)
    hashTypeBuffer.writeUInt8(bitcoin.Transaction.SIGHASH_ALL, 0)
    const signature = Buffer.concat([der, hashTypeBuffer])

    psbt.data.updateInput(index, {
      partialSig: [
        {
          pubkey: publicKey,
          signature,
        },
      ],
    })
    index++
  }

  const isValid = psbt.validateSignaturesOfAllInputs(validator)
  if (!isValid) {
    throw new Error("Signature validation failed")
  }
  psbt.finalizeAllInputs()

  return psbt.extractTransaction(true).toHex()
}

type SignatureEcdsa = {
  type: "ecdsa"
  v: number
  r: string
  s: string
  der: string
}
type SignatureEd25519 = { type: "ed25519"; sig: string }
type Signature = SignatureEcdsa | SignatureEd25519

async function submitTransaction(
  name: string,
  params: object,
): Promise<Signature[]> {
  const id = (Math.random() + 1).toString(36).substring(7)
  const signatures = await new Promise<Signature[]>((resolve, reject) => {
    const listenSign = (e: MessageEvent) => {
      if (
        typeof e.data === "object" &&
        e.data.type === "MPC_SIGNATURE" &&
        e.data.id === id
      ) {
        resolve(e.data.signatures)
      }
      window.removeEventListener("message", listenSign)
    }
    window.addEventListener("message", listenSign)
    const popup = openConfirmWindow(name, { id, ...params })
    const interval = setInterval(() => {
      if (popup.closed) {
        clearInterval(interval)
        reject("popup closed")
      }
    }, 500)
  })

  return signatures
}

function openConfirmWindow(name: string, params: object): Window {
  const winName = "mpc"
  const winURL = MPC_APP_DOMAIN + "/wallet/confirm/" + name
  const windowoption =
    "resizable=yes,height=600,width=400,location=0,menubar=0,scrollbars=1"
  const form = document.createElement("form")
  form.setAttribute("method", "post")
  form.setAttribute("action", winURL)
  form.setAttribute("target", winName)

  for (const i in params) {
    if (Object.hasOwn(params, i)) {
      const input = document.createElement("input")
      input.type = "hidden"
      input.name = i
      input.value = params[i as keyof typeof params]
      form.appendChild(input)
    }
  }
  document.body.appendChild(form)

  const proxy = window.open("", winName, windowoption)
  if (proxy === null) {
    throw new Error("window proxy is unexpectedly null")
  }

  form.target = winName
  form.submit()
  document.body.removeChild(form)

  return proxy
}
