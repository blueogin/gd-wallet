import {
  BaseSignerWalletAdapter,
  type SignerWalletAdapter,
  type TransactionOrVersionedTransaction,
  type WalletName,
  WalletReadyState,
} from "@solana/wallet-adapter-base"
import { PublicKey, type TransactionVersion } from "@solana/web3.js"
import { type Address, getTransactionDecoder } from "gill"

import type { SVMSigner } from "@/login"

const walletName = "NewGoodWallet" as WalletName<"NewGoodWallet">
export class SolanaWallet
  extends BaseSignerWalletAdapter
  implements SignerWalletAdapter
{
  name = walletName
  url = "https://goodwallet.xyz"
  icon = "https://goodwallet.xyz/icons/192.png"
  supportedTransactionVersions: ReadonlySet<TransactionVersion> = new Set([
    0,
    "legacy",
  ])

  private _signer: SVMSigner

  constructor(signer: SVMSigner) {
    super()
    this._signer = signer
  }

  get connecting() {
    return false
  }

  get publicKey() {
    return new PublicKey(this._signer.address)
  }

  get readyState() {
    return WalletReadyState.Loadable
  }

  async signTransaction<
    T extends TransactionOrVersionedTransaction<
      this["supportedTransactionVersions"]
    >,
  >(transaction: T): Promise<T> {
    const wireFormat = transaction.serialize()

    const gillTransaction = getTransactionDecoder().decode(wireFormat)
    const [signature] = await this._signer.signTransactions([gillTransaction])

    const sig = signature[this._signer.address as Address]

    const buffer = Buffer.from(sig)
    transaction.addSignature(this.publicKey, buffer)
    return transaction
  }
  connect = () => Promise.resolve()
  disconnect = () => Promise.resolve()
}
