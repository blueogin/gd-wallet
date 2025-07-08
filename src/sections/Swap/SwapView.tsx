"use client"

import Image from "next/image"
import React from "react"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "./SwapView.module.css"
import AmountInputBox from "./components/AmountInputBox/AmountInputBox"
import AssetSelectBox from "./components/AssetSelectBox/AssetSelectBox"
import RouteSlider from "./components/RouteSlider/RouteSlider"
import lifi from "./lifi.svg"
import { lifiState } from "./lifiStore"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import Typography from "@/ui/typography/Typography"

export default function SwapView() {
  const swapTranslations = useTranslation().translations.swap
  setBottomSheetProps({ title: swapTranslations.title })
  const { isInitialized, error } = useSnapshot(lifiState)
  if (!isInitialized) {
    return error ? (
      <div className={styles.wrapper}>
        <Typography color="--color-red" style="14-600">
          {error}
        </Typography>
      </div>
    ) : (
      <LoadingSpinner />
    )
  }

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
