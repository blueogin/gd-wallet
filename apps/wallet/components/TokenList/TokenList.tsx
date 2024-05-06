"use client"

import { TokenItemView } from "./TokenItem"
import { TokenItemViewAlt } from "./TokenItemAlt"
import type { TokenItem } from "./types"
import type { TokenIdentifier } from "@/tokens/types"

export type TokenListProps = {
  tokenList?: Array<TokenItem & TokenIdentifier>
  selectedTokenIdentifier?: TokenIdentifier
  onTokenIdentifierChange?: (tokenId: TokenIdentifier) => void
  hasDivider?: boolean
  useAlt?: boolean
}

export const TokenList = ({
  tokenList,
  selectedTokenIdentifier,
  onTokenIdentifierChange,
  hasDivider,
  useAlt = false,
}: TokenListProps) => (
  <div className={`flex flex-col ${hasDivider && "divide-y divide-gray-3"}`}>
    {tokenList &&
      tokenList.map((token) =>
        useAlt ? (
          <TokenItemViewAlt
            key={`${token.symbol}-${token.chainId}`}
            token={token}
            isSelected={selectedTokenIdentifier?.isEqual(token)}
            onClick={() => onTokenIdentifierChange?.(token)}
          />
        ) : (
          <TokenItemView
            key={`${token.symbol}-${token.chainId}`}
            token={token}
            isSelected={selectedTokenIdentifier?.isEqual(token)}
            onClick={() => onTokenIdentifierChange?.(token)}
          />
        ),
      )}
  </div>
)
