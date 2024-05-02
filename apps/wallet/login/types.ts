import type { Signer } from "ethers/providers"

export type ISigner = Pick<
  Signer,
  "getAddress" | "signTransaction" | "signMessage"
>

export type ISignerSession = {
  signer: ISigner
  authProvider?: string
  userName?: string
  profileImage?: string
} & (IBrowserSession | IPrivateKeySession)

type IBrowserSession = {
  type: "BROWSER"
}

type IPrivateKeySession = {
  type: "PRIVATE_KEY"
  privateKey: string
}
