import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useMountEffect } from "@react-hookz/web"
import { BsCaretDownFill, BsWallet2 } from "react-icons/bs"

import { getChainName } from "@/chain/chains"
import { getChainProvider } from "@/chain/provider/provider"
import { Questionmark } from "@/components/Icons"
import PillButton from "@/components/pill-button/PillButton"
import { formatTokenValue } from "@/components/Utils/format"
import { isAmountSafe, parseAmount } from "@/ethers-utils"
import { TokensDrawer } from "@/sections/Swap/components/TokensDrawer/TokensDrawer"
import { useCurrency } from "@/stores/currencyStore"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"
import { useTranslation } from "@/translations"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"
import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import { setAmount, setTokenId, useFormSnapshot } from "../hooks/form"
import { useAmountLimits, useSelectedTokens } from "../hooks/transaction"
import styles from "../SendView.module.css"

export const SendAmount = (props: { inert?: boolean }) => {
  const sendTranslations = useTranslation().translations.send
  const { amount } = useFormSnapshot()
  const { minAmount, maxAmount } = useAmountLimits() ?? {}
  const { convertUsdValue } = useCurrency()

  const isExceedingSelectedTokenLimits = useCallback(
    (inputValue: string) => {
      if (!maxAmount || !isAmountSafe(inputValue)) return false
      const parsedValue = parseAmount(inputValue)
      return !parsedValue.isZero() && parsedValue.gt(parseAmount(maxAmount))
    },
    [maxAmount],
  )

  const isLessThanSelectedTokenLimits = useCallback(
    (inputValue: string) => {
      if (!minAmount || !isAmountSafe(inputValue)) return false
      const parsedValue = parseAmount(inputValue)
      return !parsedValue.isZero() && parsedValue.lt(parseAmount(minAmount))
    },
    [minAmount],
  )

  const { selectedToken, selectedTokenBalance, selectedNativeToken } =
    useSelectedTokens()

  const [openDrawer, setOpenDrawer] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const spanRef = useRef<HTMLSpanElement>(null)

  useMountEffect(() => {
    if (!selectedToken) setOpenDrawer(true)
  })

  useEffect(() => {
    if (spanRef.current && inputRef.current) {
      inputRef.current.style.width = `${spanRef.current.offsetWidth}px`
    }
  }, [amount])
  const amountInUsd = useMemo(
    () =>
      amount && selectedTokenBalance
        ? mulWithTokenBalanceUsdPrice(amount, selectedTokenBalance)?.toString()
        : undefined,
    [amount, selectedTokenBalance],
  )

  const varInputFontSize = useMemo(() => {
    const length = amount?.length ?? 1
    return Math.max(18, 40 - (length * 22) / 14)
  }, [amount])

  const tokenSelectorBtn = (
    <div
      className={styles.sendAmountTokenSelector}
      onClick={() => setOpenDrawer(true)}
    >
      <Image
        style={{ borderRadius: 50 }}
        src={
          selectedToken
            ? `/api/tokens/${selectedToken.address}/${selectedToken.chainId}/logo`
            : Questionmark
        }
        loader={({ src }) => src}
        alt={selectedToken?.symbol || sendTranslations.selectToken}
        width={32}
        height={32}
        unoptimized
        blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
        placeholder="blur"
      />

      <div className={styles.sendAmountTokenInfo}>
        <Typography style="16-600">
          {selectedToken?.symbol ?? sendTranslations.selectToken}
          <BsCaretDownFill color="white" />
        </Typography>
        {selectedToken?.chainId ? (
          <Typography style="14-400" color="--color-grey">
            on {getChainName(selectedToken.chainId)}
          </Typography>
        ) : null}
      </div>
    </div>
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      let value = e.currentTarget.value.replace(",", ".")

      if (value.startsWith(".") || value.startsWith(",")) {
        value = "0" + value
      }

      if (
        value.length > 22 ||
        isNaN(Number(value)) ||
        (maxAmount && Number(value) > Number(maxAmount)) ||
        value.split(".").length > 2
      ) {
        return
      }

      if (
        value.includes(".") &&
        value.split(".")[1].length > (selectedToken?.decimals ?? 0)
      ) {
        return
      }

      if (
        value.startsWith("00") ||
        (value.startsWith("0") && !value.startsWith("0."))
      ) {
        value = value.slice(1)
      }

      setAmount(value)
    },
    [maxAmount, selectedToken],
  )

  const chainProvider = selectedToken && getChainProvider(selectedToken.chainId)

  return (
    <GradBox
      align="start"
      fullWidth
      borderColor="--color-dark-grey"
      tabIndex={1}
      onClick={() => inputRef.current?.focus()}
      isSelected={true}
      disabled={props.inert}
    >
      {selectedToken ? (
        <div className={styles.sendAmountContainer}>
          {props.inert ? null : (
            <div className={styles.sendAmountHeader}>
              {tokenSelectorBtn}

              <PillButton
                label={sendTranslations.max}
                disabled={!maxAmount || amount === maxAmount}
                onClick={() => {
                  if (!maxAmount) return
                  setAmount(maxAmount)
                }}
              />
            </div>
          )}

          <div className={styles.sendAmountInputContainer}>
            <div className={styles.sendAmountInputWrapper}>
              <input
                ref={inputRef}
                title="Input amount"
                className={styles.sendAmountInput}
                readOnly={props.inert}
                type="text"
                inputMode="decimal"
                min={minAmount}
                max={maxAmount}
                value={amount || ""}
                placeholder="0"
                autoFocus={true}
                onChange={handleInputChange}
                style={{
                  fontSize: varInputFontSize,
                  visibility: openDrawer ? "hidden" : "visible",
                  pointerEvents: openDrawer ? "none" : "auto",
                  width: 25,
                }}
              />

              <span
                ref={spanRef}
                className={styles.sendAmountHiddenSpan}
                style={{ fontSize: varInputFontSize }}
              >
                {amount || "0"}
              </span>

              <span
                className={styles.sendAmountTokenSymbol}
                style={{ fontSize: varInputFontSize }}
              >
                {selectedToken?.symbol}
              </span>
            </div>

            <Typography style="12-400" color="--color-light-grey">
              {convertUsdValue(amountInUsd)}
            </Typography>
          </div>

          <div className={styles.sendAmountFooter}>
            {isExceedingSelectedTokenLimits(amount ?? "") ||
            maxAmount === "0" ? (
              <Typography style="12-400" color="--color-red" align="center">
                {sendTranslations.insufficientResourcesForNetworkCost(
                  selectedNativeToken?.symbol ?? "",
                  chainProvider?.family === "EVM",
                )}
              </Typography>
            ) : isLessThanSelectedTokenLimits(amount ?? "") ? (
              <Typography style="12-400" color="--color-red" align="center">
                {sendTranslations.lessThanMinimumAmount}
              </Typography>
            ) : props.inert ? null : (
              <>
                <BsWallet2 style={{ marginRight: 4 }} />{" "}
                <Typography
                  style="12-400"
                  color="--color-light-grey"
                  align="center"
                >
                  {maxAmount
                    ? formatTokenValue(maxAmount, selectedToken.symbol)
                    : null}{" "}
                  {sendTranslations.availableFunds}
                </Typography>
              </>
            )}
          </div>
        </div>
      ) : (
        tokenSelectorBtn
      )}

      <TokensDrawer
        filter="onlyTokensWithBalance"
        selectedToken={selectedToken}
        isOpen={openDrawer}
        onClose={() => {
          inputRef.current?.focus()
          setOpenDrawer(false)
        }}
        onSelect={(token) => {
          setTokenId(token)
          setAmount(undefined)
          setOpenDrawer(false)
        }}
      />
    </GradBox>
  )
}
