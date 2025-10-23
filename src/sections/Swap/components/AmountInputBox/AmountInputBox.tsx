"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useDebouncedEffect } from "@react-hookz/web"
import { formatUnits, parseUnits } from "ethers"
import { BsXCircleFill } from "react-icons/bs"
import { useSnapshot } from "valtio"

import { formatTokenValue } from "@/components/Utils/format"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useCurrency } from "@/stores/currencyStore"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"
import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import { swapState, updateSwapAmount } from "../../swapStore"
import styles from "./AmountInputBox.module.css"

export default function AmountInputBox() {
  const { translations } = useTranslation()
  const { convertUsdValue } = useCurrency()

  const swapSnap = useSnapshot(swapState)
  const origin = swapSnap.origin
  const fromAmount = swapSnap.fromAmount
  const [uiAmount, setUiAmount] = useState<string>("0")

  const { balances, prices } = useTokenBalances()

  useDebouncedEffect(
    () => {
      let amountUnits = BigInt(0)
      try {
        if (origin) {
          amountUnits = parseUnits(uiAmount, origin.decimals)
        }
      } finally {
        updateSwapAmount(amountUnits)
      }
    },
    [origin, uiAmount],
    500,
  )
  //If fromAmount is set from the outside, we need to set the ui-amount accordingly
  useEffect(() => {
    if (origin) {
      setUiAmount(formatUnits(fromAmount, origin.decimals))
    }
  }, [origin, fromAmount])

  const maxAmount = useMemo(() => {
    if (!balances || !origin) {
      return BigInt(0)
    }
    const chain = balances.byChain.get(origin.chainId)
    return parseUnits(
      chain?.get(origin.address)?.amount ?? "0",
      origin.decimals,
    )
  }, [balances, origin])

  const totalValue = useMemo(
    () =>
      origin && prices && uiAmount
        ? Number(prices.getBy(origin)) * Number(uiAmount)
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
            src={`/api/tokens/${origin.address}/${origin.chainId}/logo`}
            loader={({ src }) => src}
            unoptimized
            alt={origin.symbol}
            width={32}
            height={0}
            blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
            placeholder="blur"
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
                try {
                  const valueAsBigint = parseUnits(
                    e.currentTarget.value,
                    origin.decimals,
                  )
                  if (valueAsBigint > maxAmount) return
                  setUiAmount(e.currentTarget.value)
                } catch {
                  setUiAmount("0")
                }
              }}
            />

            <Typography style="14-400" color="--color-grey" truncate={true}>
              {convertUsdValue(totalValue)}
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
                <BsXCircleFill
                  size={20}
                  color="grey"
                  onClick={() => setUiAmount("0")}
                />
              ) : null}
              <button
                type="button"
                className={styles.maxBtn}
                onClick={() => {
                  if (!maxAmount) return
                  setUiAmount(formatUnits(maxAmount, origin.decimals))
                }}
              >
                <Typography style="12-600" color="--color-blue">
                  MAX
                </Typography>
              </button>
            </div>

            <Typography style="14-400" color="--color-grey" noWrap={true}>
              {maxAmount
                ? formatTokenValue(
                    formatUnits(maxAmount, origin.decimals),
                    origin.symbol,
                  )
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
