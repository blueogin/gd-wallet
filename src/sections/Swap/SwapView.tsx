"use client"

import { EVM, createConfig } from "@lifi/sdk"
import { useMountEffect } from "@react-hookz/web"
import Image from "next/image"
import React from "react"
import { createWalletClient, http } from "viem"
import { privateKeyToAccount } from "viem/accounts"
import { celo, fuse, mainnet } from "viem/chains"

import { useTranslation } from "translations"

import styles from "./SwapView.module.css"
import AmountInputBox from "./components/AmountInputBox/AmountInputBox"
import AssetSelectBox from "./components/AssetSelectBox/AssetSelectBox"
import RouteSlider from "./components/RouteSlider/RouteSlider"
import lifi from "./lifi.svg"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { getPrivateKey } from "@/login/adapters/privatekey"
import { getSessionFromLocalStorage } from "@/login/context/SessionContext/storage"
import Typography from "@/ui/typography/Typography"

const initLifiConfig = async () => {
  const session = await getSessionFromLocalStorage()

  const privateKey =
    session &&
    session.type === "PRIVATE_KEY" &&
    getPrivateKey("EVM", session?.masterSeed)

  const account = privateKeyToAccount(`0x${privateKey}`)

  const chains = [celo, mainnet, fuse]

  const client = createWalletClient({
    account,
    chain: mainnet,
    transport: http(),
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
            transport: http(),
          }),
      }),
    ],
  })
}

export default function SwapView() {
  const swapTranslations = useTranslation().translations.swap
  setBottomSheetProps({ title: swapTranslations.title })

  useMountEffect(() => {
    initLifiConfig()
  })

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
