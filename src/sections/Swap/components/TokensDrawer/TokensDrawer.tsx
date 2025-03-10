"use client"

import { useDebouncedEffect } from "@react-hookz/web"
import Image from "next/image"
import React, { useCallback, useMemo, useRef, useState } from "react"
import { IoMdCheckmark, IoMdCloseCircle } from "react-icons/io"
import { MdSearch } from "react-icons/md"

import styles from "./TokensDrawer.module.css"
import { getChainName } from "@/chain/chains"
import { getChainProvider } from "@/chain/provider/provider"
import { Questionmark } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { getChainIcon } from "@/components/Typo/ChainIcon"
import { formatTokenValue, formatUSDValue } from "@/components/Utils/format"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { TokenIdentifier, TokenInfo } from "@/tokens/types"
import { useTranslation } from "@/translations"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export const TokensDrawer = (props: {
  isOpen: boolean
  filter: "onlyTokensWithBalance" | "allTokens"
  onClose: () => void
  onSelect: (token: TokenIdentifier & TokenInfo) => void
  openDrawer?: "origin" | "target"
  selectedToken?: TokenIdentifier & TokenInfo
}) => {
  const { translations } = useTranslation()
  const { tokens, prices, balances, isLoading } = useTokenBalances()

  const [search, setSearch] = useState<string>("")

  const availableChains = useMemo(() => {
    switch (props.filter) {
      case "onlyTokensWithBalance":
        return (
          Array.from(balances?.byChain.keys() ?? [])
            .filter((chainId) => balances?.byChain.get(chainId)?.size)
            //For now only EVM chains can be selected
            .filter((chainId) => getChainProvider(chainId).family === "EVM")
            .sort((a, b) => a - b)
        )
      default:
        return Array.from(tokens?.keys() ?? [])
          .filter((chainId) => getChainProvider(chainId).family === "EVM")
          .sort((a, b) => a - b)
    }
  }, [tokens, balances, props.filter])

  const [selectedChainId, setSelectedChainId] = useState<number>(0)

  useDebouncedEffect(
    () => {
      if (!selectedChainId && !isLoading) {
        setSelectedChainId(availableChains[0])
      }
    },
    [availableChains, selectedChainId, isLoading],
    200,
  )

  const consideredTokens = useMemo(() => {
    const tokensForChain = Array.from(
      tokens?.get(selectedChainId)?.values() ?? [],
    )
    if (props.filter === "onlyTokensWithBalance") {
      return tokensForChain.filter(
        (token) => balances?.byChain.getBy(token) !== undefined,
      )
    }
    return tokensForChain
  }, [tokens, balances, selectedChainId, props.filter])

  const trimmedSearch = useMemo(() => search.trim(), [search])

  const searchTokens = useMemo(() => {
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

  const chainListRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const [scrollLeft, setScrollLeft] = useState(0)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true)
    setStartX(e.pageX - (chainListRef.current?.offsetLeft || 0))
    setScrollLeft(chainListRef.current?.scrollLeft || 0)
  }, [])

  const handleMouseLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return
      e.preventDefault()
      const x = e.pageX - (chainListRef.current?.offsetLeft || 0)
      const walk = x - startX
      if (chainListRef.current) {
        chainListRef.current.scrollLeft = scrollLeft - walk
      }
    },
    [isDragging, startX, scrollLeft],
  )

  return (
    <BottomSlider isOpen={props.isOpen} setIsOpen={props.onClose}>
      <div
        className={styles.chainList}
        ref={chainListRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
      >
        {availableChains.map((chainId) => (
          <GradBox
            key={chainId}
            borderColor="--color-dark-grey"
            padding="--spacing-4"
            isSelected={selectedChainId === chainId}
            onClick={() => setSelectedChainId(chainId)}
          >
            <div className={styles.chainBox}>
              <Image
                src={getChainIcon(chainId)}
                loader={({ src }) => src}
                unoptimized
                style={{ borderRadius: 50 }}
                alt={getChainName(chainId)}
                width={32}
                height={32}
              />
              <Typography style="12-400" color="--color-grey" align="center">
                {getChainName(chainId)}
              </Typography>
            </div>
          </GradBox>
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
                      {formatTokenValue(
                        balances?.byChain.getBy(token)?.amount ?? 0,
                        token.symbol,
                      )}
                    </>
                  ) : null}
                </Typography>
              </div>
            </div>

            {token.address === props.selectedToken?.address &&
            token.chainId === props.selectedToken?.chainId ? (
              <IoMdCheckmark size={32} />
            ) : null}
          </div>
        ))}
      </div>
    </BottomSlider>
  )
}
