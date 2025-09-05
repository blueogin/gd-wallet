"use client"

import { useMemo } from "react"
import Image from "next/image"

import { getChainName } from "@/chain/chains"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import slide1 from "@/sections/Login/slider-icons/slide1.svg"
import type { TokenIdentifier } from "@/tokens/types"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

import { TokenItemView } from "./TokenItem"
import { TokenItemViewAlt } from "./TokenItemAlt"

export type TokenListProps = {
  selectedChainId?: number
  selectedTokenIdentifier?: TokenIdentifier
  onTokenIdentifierChange?: (tokenId: TokenIdentifier) => void
  hasDivider?: boolean
  useAlt?: boolean
}

export const TokenList = ({
  selectedChainId,
  selectedTokenIdentifier,
  onTokenIdentifierChange,
  hasDivider,
  useAlt = false,
}: TokenListProps) => {
  const { balances, tokens, isLoading } = useTokenBalances()
  const { translations } = useTranslation()

  const tokenList = useMemo(
    () =>
      tokens &&
      balances &&
      balances.byUsdValue.flatMap((balance) => {
        const token = tokens.getBy(balance)
        const { chainId } = balance

        if (selectedChainId && chainId !== selectedChainId) {
          return []
        }

        return token === undefined
          ? []
          : [
              {
                ...token,
                ...balance,
                chainName: getChainName(chainId),
              },
            ]
      }),
    [tokens, balances, selectedChainId],
  )

  return (
    <div
      className={`flex flex-col overflow-y-auto ${hasDivider && "divide-y divide-gray-3"}`}
    >
      {tokenList && tokenList.length > 0 ? (
        tokenList.map((token) =>
          useAlt ? (
            <TokenItemViewAlt
              key={`${token.address}-${token.chainId}`}
              token={token}
              isSelected={selectedTokenIdentifier?.isEqual(token)}
              onClick={() => onTokenIdentifierChange?.(token)}
            />
          ) : (
            <TokenItemView
              key={`${token.address}-${token.chainId}`}
              token={token}
              isSelected={selectedTokenIdentifier?.isEqual(token)}
              onClick={() => onTokenIdentifierChange?.(token)}
            />
          ),
        )
      ) : isLoading ? (
        <div className="mt-20">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 mt-[5%] filter grayscale">
          <Image src={slide1} alt={translations.home.noTokens.title} />
          <Typography align="center" style="20-600" color="--color-dark-grey">
            {translations.home.noTokens.title}
          </Typography>
          <Typography align="center" style="14-400" color="--color-dark-grey">
            {translations.home.noTokens.description}
          </Typography>
        </div>
      )}
    </div>
  )
}
