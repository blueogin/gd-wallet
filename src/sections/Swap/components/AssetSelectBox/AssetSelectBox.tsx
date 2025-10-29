"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { BsHandIndex } from "react-icons/bs"
import { useSnapshot } from "valtio"

import { getChainName } from "@/chain/chains"
import { Swap } from "@/components/Icons"
import { TokenLogo } from "@/components/TokenLogo/TokenLogo"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import {
  swapState,
  updateOriginToken,
  updateTargetToken,
} from "@/sections/Swap/swapStore"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

import { TokensDrawer } from "../TokensDrawer/TokensDrawer"
import styles from "./AssetSelectBox.module.css"

export default function AssetSelectBox() {
  const { translations } = useTranslation()
  const swapSnap = useSnapshot(swapState)
  const [openDrawer, setOpenDrawer] = useState<"origin" | "target">()

  const searchParams = useSearchParams()
  const { tokens } = useTokenBalances()

  useEffect(() => {
    const toChainId = searchParams.get("toChainId")
    const toTokenAddress = searchParams.get("toTokenAddress")

    if (!toChainId || !toTokenAddress) return

    const chainId = parseInt(toChainId, 10)
    if (isNaN(chainId)) return

    if (!tokens) return

    const token = tokens.get(chainId)?.get(toTokenAddress)
    if (token) {
      updateTargetToken(token)
    }
  }, [searchParams, tokens])

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.symbolSelectBox}
        onClick={() => {
          if (openDrawer === "origin") {
            setOpenDrawer(undefined)
          } else {
            setOpenDrawer("origin")
          }
        }}
      >
        {/* from */}
        {/* <Typography style="12-600">From</Typography> */}
        <Typography style="12-600">
          {translations.swap.selectBoxFromHeader}
        </Typography>

        <div className={styles.symbolContainer}>
          {swapSnap.origin?.symbol ? (
            <TokenLogo
              style={{
                borderRadius: 50,
              }}
              address={swapSnap.origin.address}
              chainId={swapSnap.origin.chainId}
              loader={({ src }) => src}
              alt={swapSnap.origin.symbol}
            />
          ) : (
            <BsHandIndex size={32} />
          )}

          {swapSnap.origin ? (
            <div className={styles.symbolBox}>
              <Typography style="16-600" truncate={true}>
                {swapSnap.origin?.symbol}
              </Typography>
              <Typography style="12-400" color="--color-grey" truncate={true}>
                on {getChainName(swapSnap.origin.chainId)}
              </Typography>
            </div>
          ) : (
            <div className={styles.symbolBox}>
              {/* <Typography style="12-400">Select an origin token</Typography> */}
              <Typography style="12-400">
                {translations.swap.selectBoxFromPlaceholder}
              </Typography>
            </div>
          )}
        </div>
      </div>

      {/*Swap icon */}
      <Image src={Swap} alt="Swap" unoptimized className={styles.swapIcon} />

      <div
        className={styles.symbolSelectBox}
        onClick={() => {
          if (openDrawer === "target") {
            setOpenDrawer(undefined)
          } else {
            setOpenDrawer("target")
          }
        }}
      >
        {/* <Typography style="12-600">To</Typography> */}
        <Typography style="12-600">
          {translations.swap.selectBoxToHeader}
        </Typography>

        <div className={styles.symbolContainer}>
          {swapSnap.target?.symbol ? (
            <TokenLogo
              address={swapSnap.target.address}
              chainId={swapSnap.target.chainId}
              loader={({ src }) => src}
              alt={swapSnap.target.symbol}
              style={{
                borderRadius: 50,
              }}
            />
          ) : (
            <BsHandIndex size={32} />
          )}

          {swapSnap.target ? (
            <div className={styles.symbolBox}>
              <Typography style="16-600" truncate={true}>
                {swapSnap.target.symbol}
              </Typography>
              <Typography style="12-400" color="--color-grey" truncate={true}>
                on {getChainName(swapSnap.target.chainId)}
              </Typography>
            </div>
          ) : (
            <div className={styles.symbolBox}>
              {/* <Typography style="12-400">Select a target token</Typography> */}
              <Typography style="12-400">
                {translations.swap.selectBoxToPlaceholder}
              </Typography>
            </div>
          )}
        </div>
      </div>

      <TokensDrawer
        filter="onlyTokensWithBalance"
        isOpen={openDrawer === "origin" || false}
        openDrawer="origin"
        onClose={() => {
          setOpenDrawer(undefined)
        }}
        onSelect={(token) => {
          updateOriginToken(token)
          setOpenDrawer(undefined)
        }}
        selectedToken={swapSnap.origin}
      />

      <TokensDrawer
        filter="allTokens"
        isOpen={openDrawer === "target" || false}
        openDrawer="target"
        onClose={() => {
          setOpenDrawer(undefined)
        }}
        onSelect={(token) => {
          updateTargetToken(token)
          setOpenDrawer(undefined)
        }}
        selectedToken={swapSnap.target}
      />
    </div>
  )
}
