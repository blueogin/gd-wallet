"use client"

import type React from "react"
import { useCallback, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useDebouncedEffect } from "@react-hookz/web"
import { BsCheckLg, BsSearch, BsXCircleFill } from "react-icons/bs"

import { getChainName } from "@/chain/chains"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { TokenLogo } from "@/components/TokenLogo/TokenLogo"
import { getChainIcon } from "@/components/Typo/ChainIcon"
import { formatTokenValue } from "@/components/Utils/format"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useCurrency } from "@/stores/currencyStore"
import type { TokenIdentifier, TokenInfo } from "@/tokens/types"
import { useTranslation } from "@/translations"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"
import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import styles from "./TokensDrawer.module.css"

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
  const { convertUsdValue } = useCurrency()
  const [search, setSearch] = useState<string>("")

  const availableChains = useMemo(() => {
    switch (props.filter) {
      case "onlyTokensWithBalance":
        return Array.from(balances?.byChain.keys() ?? [])
          .filter((chainId) => balances?.byChain.get(chainId)?.size)
          .sort((a, b) => a - b)
      default:
        return Array.from(tokens?.keys() ?? []).sort((a, b) => a - b)
    }
  }, [tokens, balances, props.filter])

  const [selectedChainId, setSelectedChainId] = useState<number>(0)

  useDebouncedEffect(
    () => {
      if (selectedChainId == undefined && !isLoading) {
        setSelectedChainId(availableChains[0])
      }
    },
    [availableChains, selectedChainId, isLoading],
    200,
  )

  const consideredTokens = useMemo(() => {
    const tokensToFilter =
      selectedChainId === 0
        ? Array.from(tokens?.values() ?? [])
            .flatMap((map) => Array.from(map.values()))
            .sort((a, b) => (b.marketCapUSD ?? -1) - (a.marketCapUSD ?? -1))
        : Array.from(tokens?.get(selectedChainId)?.values() ?? [])

    if (props.filter === "onlyTokensWithBalance") {
      return tokensToFilter.filter(
        (token) => balances?.byChain.getBy(token) !== undefined,
      )
    }
    return tokensToFilter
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
        <GradBox
          key={0}
          borderColor="--color-dark-grey"
          padding="--spacing-4"
          isSelected={selectedChainId === 0}
          onClick={() => setSelectedChainId(0)}
        >
          <div className={styles.chainBox}>
            <Image
              alt=""
              unoptimized
              width={32}
              blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
              placeholder="blur"
              height={32}
              loader={({ src }) => src}
              style={{ borderRadius: 50 }}
              src={getChainIcon(null)}
            />
            <Typography style="12-400" color="--color-grey" align="center">
              All
            </Typography>
          </div>
        </GradBox>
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
                unoptimized
                width={32}
                blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
                placeholder="blur"
                height={32}
                loader={({ src }) => src}
                style={{ borderRadius: 50 }}
                src={getChainIcon(chainId)}
                alt={getChainName(chainId)}
              />
              <Typography style="12-400" color="--color-grey" align="center">
                {getChainName(chainId)}
              </Typography>
            </div>
          </GradBox>
        ))}
      </div>

      <div className={styles.searchBox}>
        <BsSearch size={18} className={styles.searchIcon} />
        <input
          title="Search field"
          className={styles.searchInput}
          type="text"
          placeholder={"Search token"}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
        />
        {search ? (
          <BsXCircleFill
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
            key={`${token.address}-${token.chainId}`}
            className={styles.tokenBox}
          >
            <TokenLogo
              address={token.address}
              chainId={token.chainId}
              alt={token.name}
              style={{ borderRadius: 50 }}
              showChainBadge={selectedChainId === 0}
            />
            <div className={styles.tokenSymbolContainer}>
              <Typography style="16-600" truncate={true}>
                {token.symbol}
              </Typography>

              <div className={styles.tokenValues}>
                <Typography style="12-400" color="--color-grey">
                  {translations.swap.drawerPriceTag}:{" "}
                  {convertUsdValue(prices?.getBy(token))}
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
              <BsCheckLg size={32} />
            ) : null}
          </div>
        ))}
      </div>
    </BottomSlider>
  )
}
