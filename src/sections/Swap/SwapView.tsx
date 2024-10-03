"use client"

import { EVM, createConfig } from "@lifi/sdk"
import { TransactionRequest } from "ethers"
import { TypedDataDomain } from "ethers"
import { TypedDataField } from "ethers"
import Image from "next/image"
import React, { useEffect } from "react"
import { useSnapshot } from "valtio"
import {
  type Hex,
  type TransactionSerializable,
  createWalletClient,
  http,
} from "viem"
import { toAccount } from "viem/accounts"
import { celo, fuse, mainnet } from "viem/chains"

import { useTranslation } from "translations"

import styles from "./SwapView.module.css"
import AmountInputBox from "./components/AmountInputBox/AmountInputBox"
import AssetSelectBox from "./components/AssetSelectBox/AssetSelectBox"
import RouteSlider from "./components/RouteSlider/RouteSlider"
import lifi from "./lifi.svg"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { config } from "@/config"
import { EVMSigner } from "@/ethers-utils"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { sessionState } from "@/login/context/SessionContext/storage"
import Typography from "@/ui/typography/Typography"

/** Copied from ThirdWeb's sdk
 * https://github.com/thirdweb-dev/js/blob/main/packages/thirdweb/src/adapters/ethers6.ts#L496
 * */
const alignTxToEthers = (tx: TransactionSerializable) => {
  const { type: viemType, gas: gasLimit, ...rest } = tx

  // massage "type" to fit ethers
  let type: number | null
  switch (viemType) {
    case "legacy": {
      type = 0
      break
    }
    case "eip2930": {
      type = 1
      break
    }
    case "eip1559": {
      type = 2
      break
    }
    default: {
      type = null
      break
    }
  }
  return {
    ...rest,
    gasLimit,
    type,
  } as TransactionRequest
}

const initLifiConfig = async (signer: EVMSigner) => {
  const account = toAccount({
    address: signer.address as Hex,
    async signMessage({ message }) {
      return signer.signMessage(
        typeof message === "string" ? message : message.raw,
      ) as Promise<Hex>
    },
    async signTransaction(transaction) {
      return signer.signTransaction(
        alignTxToEthers(transaction),
      ) as Promise<Hex>
    },
    async signTypedData(data) {
      return (await signer.signTypedData(
        data.domain as TypedDataDomain,
        data.types as Record<string, TypedDataField[]>,
        data.message as Record<string, unknown>,
      )) as Hex
    },
  })

  const chains = [celo, mainnet, fuse]

  const client = createWalletClient({
    account,
    chain: mainnet,
    transport: http(config.rpcUrls[mainnet.id]),
  })

  createConfig({
    integrator: "goodwallet",
    providers: [
      EVM({
        getWalletClient: async () => client,
        switchChain: async (chainId) =>
          createWalletClient({
            account,
            chain: chains.find((chain) => chain.id == chainId),
            transport: http(config.rpcUrls[chainId]),
          }),
      }),
    ],
  })
}

export default function SwapView() {
  const swapTranslations = useTranslation().translations.swap
  setBottomSheetProps({ title: swapTranslations.title })
  const sessionSnap = useSnapshot(sessionState)
  const evmSigner = sessionSnap.session?.signer.EVM
  //Preload token balances
  useTokenBalances(config, evmSigner?.address)

  useEffect(() => {
    if (evmSigner) {
      initLifiConfig(evmSigner)
    }
  }, [evmSigner])

  return (
    <div className={styles.wrapper}>
      <AssetSelectBox />
      <AmountInputBox />
      <RouteSlider />

      <div className={styles.footer}>
        <Typography color="--color-light-grey" style="12-400">
          Powered by
          <Image
            className="rounded-full"
            src={lifi}
            alt="Swap"
            unoptimized
            width={40}
          />
        </Typography>
      </div>
    </div>
  )
}
