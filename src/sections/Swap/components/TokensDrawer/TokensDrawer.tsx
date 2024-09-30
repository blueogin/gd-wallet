"use client"

import { Token, getChains } from "@lifi/sdk"
import Image from "next/image"
import React, { useMemo, useState } from "react"
import { IoMdCheckmark } from "react-icons/io"
import { useSnapshot } from "valtio"

import { swapState } from "../../swapStore"
import styles from "./TokensDrawer.module.css"
import { Questionmark } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { formatUSDValue, formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { CELO, CELO_ADDRESS, ZERO_ADDRESS } from "@/ethers-utils/constants"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export const TokensDrawer = (props: {
  tokens: Token[]
  isOpen: boolean
  onClose: () => void
  onSelect: (token: Token) => void
  openDrawer?: "origin" | "target"
  lifiChains?: Awaited<ReturnType<typeof getChains>>
}) => {
  const { translations } = useTranslation()
  const swapSnap = useSnapshot(swapState)
  const evmAddress = useSessionContext().signer?.EVM.address
  const { balances } = useTokenBalances(config, evmAddress)

  const availableChains = useMemo(() => {
    if (!props.lifiChains || !props.tokens) return []
    return props.lifiChains.filter((chain) =>
      props.tokens?.some((token) => token.chainId === chain.id),
    )
  }, [props.lifiChains, props.tokens])

  const [selectedChainId, setSelectedChainId] = useState(availableChains[0]?.id)

  const availableTokens = useMemo(() => {
    return props.tokens
      .filter((token) => token.chainId === selectedChainId)
      .slice(0, 200)
  }, [selectedChainId, props.tokens])

  const getTokenBalance = (token: Token) => {
    if (!balances) return 0
    const chain = balances.byChain.get(token.chainId)
    if (!chain) return 0
    const amount = chain.get(token.address)?.amount
    // celo case
    if (
      token.chainId === CELO &&
      token.address.toLowerCase() === CELO_ADDRESS.toLowerCase()
    ) {
      return Number(chain?.get(ZERO_ADDRESS)?.amount)
    }
    return Number(amount || 0)
  }

  return (
    <BottomSlider isOpen={props.isOpen} setIsOpen={props.onClose}>
      <div className={styles.chainList}>
        {/* chains */}
        {availableChains.map((chain) => (
          <div
            key={chain.id}
            className={[
              styles.chainBox,
              selectedChainId === chain.id && styles.selected,
            ].join(" ")}
            onClick={() => setSelectedChainId(chain.id)}
          >
            <Image
              src={chain.logoURI || Questionmark}
              loader={({ src }) => src}
              unoptimized
              style={{ borderRadius: 50 }}
              alt={chain.name}
              width={32}
              height={32}
            />
            <Typography style="12-400" color="--color-grey" align="left">
              {chain.name}
            </Typography>
          </div>
        ))}
      </div>

      {/* tokens */}
      <div className={styles.tokenList}>
        {availableTokens.map((token) => (
          <div
            onClick={() => props.onSelect(token)}
            key={token.address}
            className={styles.tokenBox}
          >
            <Image
              src={token.logoURI || Questionmark}
              loader={({ src }) => src}
              alt={token.name}
              style={{ borderRadius: 50 }}
              width={32}
              height={32}
              unoptimized
            />

            <div className={styles.tokenSymbolContainer}>
              <Typography style="16-600" truncate={true}>
                {token.symbol}
              </Typography>

              <div className={styles.tokenValues}>
                <Typography style="12-400" color="--color-grey">
                  {translations.swap.drawerPriceTag}:{" "}
                  {token?.priceUSD ? formatUSDValue(token?.priceUSD) : ""}
                  {getTokenBalance(token) ? (
                    <>
                      {" "}
                      · {translations.swap.drawerBalanceTag}:{" "}
                      {formatValue(getTokenBalance(token), {
                        symbol: token.symbol,
                        precision: 4,
                      })}
                    </>
                  ) : null}
                </Typography>
              </div>
            </div>

            {props.openDrawer &&
            token.symbol === swapSnap?.[props.openDrawer]?.symbol &&
            token.chainId === swapSnap?.[props.openDrawer]?.chainId ? (
              <IoMdCheckmark size={32} />
            ) : null}
          </div>
        ))}
      </div>
    </BottomSlider>
  )
}
