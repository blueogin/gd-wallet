"use client"

import { Token, getChains, getTokens } from "@lifi/sdk"
import { useAsync, useMountEffect } from "@react-hookz/web"
import Image from "next/image"
import React, { useMemo, useState } from "react"
import { TbHandClick } from "react-icons/tb"
import { useSnapshot } from "valtio"

import { isSameAddress } from "ethers-utils"
import { CELO, CELO_ADDRESS, MAINNETS } from "ethers-utils/constants"

import { TokensDrawer } from "../TokensDrawer/TokensDrawer"
import styles from "./AssetSelectBox.module.css"
import { Questionmark, SwapGradient } from "@/components/Icons"
import { config } from "@/config"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import {
  swapState,
  updateOriginToken,
  updateTargetToken,
} from "@/sections/Swap/swapStore"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export default function AssetSelectBox() {
  const { translations } = useTranslation()
  const swapSnap = useSnapshot(swapState)

  const [getTokensResp, getTokensFetch] = useAsync(getTokens)
  useMountEffect(getTokensFetch.execute)

  const supportedLifiTokens = useMemo(() => {
    return MAINNETS.flatMap(
      (chainId) => getTokensResp.result?.tokens?.[chainId] ?? [],
    )
  }, [getTokensResp.result])

  const [getChainsResp, getChainsFetch] = useAsync(getChains)
  useMountEffect(getChainsFetch.execute)
  const lifiChains = getChainsResp.result ?? []

  const evmAddress = useSessionContext().signer?.EVM.address
  const { balances } = useTokenBalances(config, evmAddress)
  const [openDrawer, setOpenDrawer] = useState<"origin" | "target">()

  const tokensWithBalance = (t: Token) =>
    balances?.byChain.get(t.chainId)?.has(t.address) ||
    (t.chainId === CELO && isSameAddress(t.address, CELO_ADDRESS))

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
            <Image
              style={{ borderRadius: 50 }}
              src={swapSnap.origin.logoURI || Questionmark}
              loader={({ src }) => src}
              alt={swapSnap.origin?.symbol}
              width={32}
              height={32}
            />
          ) : (
            <TbHandClick size={32} />
          )}

          {swapSnap.origin?.chainId ? (
            <div className={styles.symbolBox}>
              <Typography style="16-600" truncate={true}>
                {swapSnap.origin?.symbol}
              </Typography>
              <Typography style="12-400" color="--color-grey" truncate={true}>
                on{" "}
                {
                  lifiChains.find((c) => c.id === swapSnap.origin?.chainId)
                    ?.name
                }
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
      <Image
        src={SwapGradient}
        alt="Swap"
        unoptimized
        className={styles.swapIcon}
      />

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
            <Image
              src={swapSnap.target.logoURI || Questionmark}
              loader={({ src }) => src}
              unoptimized
              alt={swapSnap.target.symbol}
              style={{ borderRadius: 50 }}
              width={32}
              height={32}
            />
          ) : (
            <TbHandClick size={32} />
          )}

          {swapSnap.target?.chainId ? (
            <div className={styles.symbolBox}>
              <Typography style="16-600" truncate={true}>
                {swapSnap.target.symbol}
              </Typography>
              <Typography style="12-400" color="--color-grey" truncate={true}>
                on{" "}
                {
                  lifiChains.find((c) => c.id === swapSnap.target?.chainId)
                    ?.name
                }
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
        isOpen={openDrawer === "origin" || false}
        lifiChains={lifiChains}
        openDrawer="origin"
        onClose={() => {
          setOpenDrawer(undefined)
        }}
        tokens={supportedLifiTokens.filter(tokensWithBalance)}
        onSelect={(token) => {
          updateOriginToken(token)
          setOpenDrawer(undefined)
        }}
      />

      <TokensDrawer
        isOpen={openDrawer === "target" || false}
        lifiChains={lifiChains}
        openDrawer="target"
        onClose={() => {
          setOpenDrawer(undefined)
        }}
        tokens={supportedLifiTokens}
        onSelect={(token) => {
          updateTargetToken(token)
          setOpenDrawer(undefined)
        }}
      />
    </div>
  )
}
