"use client"

import Image from "next/image"
import React, { useMemo, useState } from "react"
import { IoMdCheckmark, IoMdCloseCircle } from "react-icons/io"
import { MdSearch } from "react-icons/md"
import { useSnapshot } from "valtio"

import { swapState } from "../../swapStore"
import styles from "./TokensDrawer.module.css"
import { Questionmark } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { getChainIcon } from "@/components/Typo/ChainIcon"
import { formatUSDValue, formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { getChainName } from "@/ethers-utils/constants"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { TokenIdentifier, TokenInfo } from "@/tokens/types"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export const TokensDrawer = (props: {
  isOpen: boolean
  filter: "onlyTokensWithBalance" | "allTokens"
  onClose: () => void
  onSelect: (token: TokenIdentifier & TokenInfo) => void
  openDrawer?: "origin" | "target"
}) => {
  const { translations } = useTranslation()
  const swapSnap = useSnapshot(swapState)
  const evmAddress = useSessionContext().signer?.EVM.address
  const { tokens, prices, balances } = useTokenBalances(config, evmAddress)

  const [search, setSearch] = useState<string>("")

  const availableChains = useMemo(() => {
    switch (props.filter) {
      case "onlyTokensWithBalance":
        return Array.from(balances?.byChain.keys() ?? [])
      default:
        return Array.from(tokens?.keys() ?? [])
    }
  }, [tokens, balances, props.filter])
  const [selectedChainId, setSelectedChainId] = useState<number>(
    availableChains[0],
  )

  const consideredTokens = useMemo(() => {
    const tokensForChain = tokens?.get(selectedChainId)
    if (props.filter === "onlyTokensWithBalance") {
      return tokensForChain
        ?.values()
        .filter((token) => balances?.byChain.getBy(token) !== undefined)
        .toArray()
    }
    return tokensForChain?.values().toArray()
  }, [tokens, balances, selectedChainId, props.filter])

  const trimmedSearch = useMemo(() => search.trim(), [search])

  const searchTokens = useMemo(() => {
    if (!consideredTokens) return []
    let filteredTokens = consideredTokens
    if (trimmedSearch) {
      filteredTokens = consideredTokens.filter(
        (token) =>
          token.symbol.toLowerCase().includes(trimmedSearch.toLowerCase()) ||
          token.name.toLowerCase().includes(trimmedSearch.toLowerCase()),
      )
    }
    return filteredTokens.slice(0, 100)
  }, [consideredTokens, trimmedSearch])

  return (
    <BottomSlider isOpen={props.isOpen} setIsOpen={props.onClose}>
      <div className={styles.chainList}>
        {/* chains */}
        {availableChains.map((chainId) => (
          <div
            key={chainId}
            className={[
              styles.chainBox,
              selectedChainId === chainId && styles.selected,
            ].join(" ")}
            onClick={() => setSelectedChainId(chainId)}
          >
            <Image
              src={getChainIcon(chainId)}
              loader={({ src }) => src}
              unoptimized
              style={{ borderRadius: 50 }}
              alt={getChainName(chainId)}
              width={32}
              height={32}
            />
            <Typography style="12-400" color="--color-grey" align="left">
              {getChainName(chainId)}
            </Typography>
          </div>
        ))}
      </div>

      <div className={styles.searchBox}>
        <MdSearch size={18} className={styles.searchIcon} />
        <input
          title="Search field"
          className={styles.searchInput}
          type="text"
          placeholder={"Search token"}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
        />
        {search ? (
          <IoMdCloseCircle
            className={styles.clearIcon}
            size={20}
            onClick={() => setSearch("")}
          />
        ) : null}
      </div>

      {/* tokens */}
      <div className={styles.tokenList}>
        {searchTokens.map((token) => (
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
                  {prices?.getBy(token)
                    ? formatUSDValue(prices?.getBy(token) ?? "")
                    : "NA"}
                  {balances?.byChain.getBy(token) ? (
                    <>
                      {" "}
                      · {translations.swap.drawerBalanceTag}:{" "}
                      {formatValue(
                        balances?.byChain.getBy(token)?.amount ?? 0,
                        {
                          symbol: token.symbol,
                          precision: 4,
                        },
                      )}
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
