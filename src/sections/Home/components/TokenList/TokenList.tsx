"use client"

import { useMemo } from "react"

import { getChainName } from "ethers-utils"

import { TokenItemView } from "./TokenItem"
import { TokenItemViewAlt } from "./TokenItemAlt"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { config } from "@/config"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { TokenIdentifier } from "@/tokens/types"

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
  const { signer } = useSessionContext()

  const { balances, tokens } = useTokenBalances(config, signer?.EVM.address)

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
      {tokenList ? (
        tokenList?.map((token) =>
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
      ) : (
        <div style={{ marginTop: "20%" }}>
          <LoadingSpinner />
        </div>
      )}
    </div>
  )
}
