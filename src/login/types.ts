import type * as bitcoin from "bitcoinjs-lib"
import type { Signer } from "ethers/providers"

type Address = {
  address: string
}

export type EVMSigner = Pick<
  Signer,
  "signTransaction" | "signMessage" | "signTypedData"
> &
  Address
export type DogeSigner = Address

export type BTCSigner = {
  signPsbt: (psbt: bitcoin.Psbt) => Promise<bitcoin.Transaction>
} & Address

export type ISigner = {
  EVM: EVMSigner

  BTC: BTCSigner
  BTC_TESTNET?: BTCSigner

  DOGE?: DogeSigner
  DOGE_TESTNET?: DogeSigner
}

export type Addresses = Map<keyof ISigner, string>

export type ISignerSession = {
  signer: ISigner
  sessionOrigin: string
  authProvider?: string
  userName?: string
  profileImage?: string
} & (IBrowserSession | IPrivateKeySession)

type IBrowserSession = {
  type: "BROWSER"
}

type IPrivateKeySession = {
  type: "PRIVATE_KEY"
  masterSeed: string
}
