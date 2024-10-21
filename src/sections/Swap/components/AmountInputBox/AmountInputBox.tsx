"use client"

import { useDebouncedEffect } from "@react-hookz/web"
import Image from "next/image"
import React, { useEffect, useMemo, useState } from "react"
import { IoMdCloseCircle } from "react-icons/io"
import { useSnapshot } from "valtio"

import { swapState, updateSwapAmount } from "../../swapStore"
import styles from "./AmountInputBox.module.css"
import { Questionmark } from "@/components/Icons"
import { formatUSDValue, formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export default function AmountInputBox() {
  const { translations } = useTranslation()

  const swapSnap = useSnapshot(swapState)
  const origin = swapSnap.origin
  const fromAmount = swapSnap.fromAmount
  const [uiAmount, setUiAmount] = useState(fromAmount)

  const evmAddress = useSessionContext().signer?.EVM.address
  const { balances, prices } = useTokenBalances(config, evmAddress)

  useDebouncedEffect(() => updateSwapAmount(uiAmount), [uiAmount], 500)

  //If fromAmount is set from the outside, we need to set the ui-amount accordingly
  useEffect(() => setUiAmount(fromAmount), [fromAmount])

  const maxAmount = useMemo(() => {
    if (!balances || !origin) {
      return 0
    }
    const chain = balances.byChain.get(origin.chainId)
    const amount = chain?.get(origin.address)?.amount
    return Number(amount || 0)
  }, [balances, origin])

  const totalValue = useMemo(
    () =>
      origin && prices && uiAmount
        ? Number(prices.getBy(origin)) * uiAmount
        : 0,
    [origin, uiAmount, prices],
  )

  return (
    <div className={styles.wrapper}>
      <Typography style="14-400">
        {translations.swap.amountInputBoxHeader}
      </Typography>

      {origin?.symbol ? (
        <div className={styles.symbolContainer}>
          <Image
            className="rounded-full"
            src={origin.logoURI ?? Questionmark}
            loader={({ src }) => src}
            unoptimized
            alt={origin.symbol}
            width={32}
            height={0}
          />
          <div className={styles.symbolBox}>
            <input
              title="Input field"
              className={styles.input}
              type="number"
              pattern={"d*"}
              min={0}
              // max={maxAmount}
              value={uiAmount}
              onChange={(e) => {
                if (e.currentTarget.valueAsNumber > maxAmount) return
                setUiAmount(e.currentTarget.valueAsNumber)
              }}
            />

            <Typography style="14-400" color="--color-grey" truncate={true}>
              {formatUSDValue(totalValue)}
            </Typography>
          </div>

          <div className={styles.maxBtnBox}>
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {uiAmount ? (
                <IoMdCloseCircle
                  size={20}
                  color="grey"
                  onClick={() => setUiAmount(0)}
                />
              ) : null}
              <button
                type="button"
                className={styles.maxBtn}
                onClick={() => {
                  if (!maxAmount) return
                  setUiAmount(Number(maxAmount.toFixed(origin.decimals)))
                }}
              >
                <Typography style="12-600" color="--color-blue">
                  MAX
                </Typography>
              </button>
            </div>

            <Typography style="14-400" color="--color-grey" noWrap={true}>
              {maxAmount
                ? formatValue(maxAmount, {
                    symbol: origin.symbol,
                    precision: 4,
                  })
                : null}
            </Typography>
          </div>
        </div>
      ) : (
        <Typography style="14-400">
          {translations.swap.amountInputBoxPlaceholder}
        </Typography>
      )}
    </div>
  )
}
