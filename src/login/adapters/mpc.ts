import * as ecc from "@bitcoinerlab/secp256k1"
import * as bitcoin from "bitcoinjs-lib"
import {
  bitcoin as bitcoinParams,
  testnet as testnetParams,
} from "bitcoinjs-lib/src/networks"
import type { ValidateSigFunction } from "bitcoinjs-lib/src/psbt"
import ECPairFactory from "ecpair"
import { ethers, type TransactionLike } from "ethers"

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
    BTC_TESTNET: string
    DOGE: string
    DOGE_TESTNET: string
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

  const btcPair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.BTC, "hex"),
  )
  const btcTestnetPair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.BTC_TESTNET, "hex"),
  )
  const dogePair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.DOGE, "hex"),
  )
  const dogeTestnetPair = ECPair.fromPublicKey(
    Buffer.from(authResult.addresses.DOGE_TESTNET, "hex"),
  )

  const evmAddress = ethers.computeAddress("0x" + authResult.addresses.EVM)

  const btcAddress = bitcoin.payments.p2wpkh({
    pubkey: btcPair.publicKey,
    network: bitcoinParams,
  }).address
  if (!btcAddress) {
    throw new Error("Bitcoin address not found")
  }
  const btcTestnetAddress = bitcoin.payments.p2wpkh({
    pubkey: btcTestnetPair.publicKey,
    network: testnetParams,
  }).address
  if (!btcTestnetAddress) {
    throw new Error("Bitcoin testnet address not found")
  }

  const dogeAddress = bitcoin.payments.p2pkh({
    pubkey: dogePair.publicKey,
    network: dogeNetwork,
  }).address
  if (!dogeAddress) {
    throw new Error("DOGE address not found")
  }
  const dogeTestnetAddress = bitcoin.payments.p2pkh({
    pubkey: dogeTestnetPair.publicKey,
    network: dogeTestNetwork,
  }).address
  if (!dogeTestnetAddress) {
    throw new Error("DOGE testnet address not found")
  }

  const ret: ISignerSession = {
    type: "MPC",
    userName: authResult.name,
    profileImage: authResult.picture,
    signer: {
      BTC: {
        address: btcAddress,
        signPsbt: (psbt) => {
          return signPsbt("bitcoin", validator, btcPair.publicKey, psbt)
        },
        publicKey: btcPair.publicKey.toString("hex"),
      },
      BTC_TESTNET: {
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
      },
      DOGE: {
        address: dogeAddress,
        publicKey: dogePair.publicKey.toString("hex"),
        signPsbt: async (psbt) => {
          return signPsbt("doge", validator, dogePair.publicKey, psbt)
        },
      },
      DOGE_TESTNET: {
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
      },
      EVM: {
        address: evmAddress,
        signTransaction: async (tx) => {
          const ethersTx = ethers.Transaction.from(
            tx as TransactionLike<string>,
          )
          const rlp = ethersTx.unsignedSerialized
          const params = { rlp: rlp.substring(2) }
          const signatures = await submitTransaction("evm", params)

          const signature = signatures[0]
          if (signature === undefined) {
            throw Error("missing signature")
          }
          if (signature.type !== "ecdsa") {
            throw Error("unexpected signature curve")
          }

          ethersTx.signature = {
            r: "0x" + signature.r,
            s: "0x" + signature.s,
            v: signature.v,
          }

          return ethersTx.serialized
        },
        signMessage: () => {
          throw new Error("TODO")
        },
        signTypedData: () => {
          throw new Error("TODO")
        },
      },
    },
    sessionOrigin: "google",
  }

  return ret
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
