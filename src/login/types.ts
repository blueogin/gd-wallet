import type * as bitcoin from "bitcoinjs-lib"
import type { Signer } from "ethers/providers"
import type { KeyPairSigner } from "gill"

type Address = {
  address: string
}

export type EVMSigner = Pick<
  Signer,
  "signTransaction" | "signMessage" | "signTypedData"
> &
  Address

export type BTCSigner = {
  signPsbt: (psbt: bitcoin.Psbt) => Promise<string>
  publicKey: string
} & Address

export type SVMSigner = Pick<
  KeyPairSigner,
  "signMessages" | "signTransactions"
> &
  Address

export type ISigner = {
  EVM: EVMSigner

  BTC: BTCSigner
  BTC_TESTNET?: BTCSigner

  DOGE: BTCSigner
  DOGE_TESTNET?: BTCSigner

  SOLANA?: SVMSigner
  SOLANA_DEVNET?: SVMSigner
}

export type Addresses = Map<keyof ISigner, string>

export type ISignerSession = {
  signer: ISigner
  sessionOrigin: string
  authProvider?: string
  userName?: string
  profileImage?: string
} & (IBrowserSession | IPrivateKeySession | IMPCSession)

type IBrowserSession = {
  type: "BROWSER"
}

type IPrivateKeySession = {
  type: "PRIVATE_KEY"
  masterSeed: string
}

type IMPCSession = {
  type: "MPC"
}
