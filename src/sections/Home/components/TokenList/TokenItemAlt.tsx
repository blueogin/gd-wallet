"use client"

import { BsCheckLg } from "react-icons/bs"

import { TokenLogo } from "@/components/TokenLogo/TokenLogo"
import { formatTokenValue, formatUSDValue } from "@/components/Utils/format"

import type { TokenItem } from "./types"

type TokenItemViewProps = {
  token: TokenItem
  isSelected?: boolean
  onClick?: () => void
}

export const TokenItemViewAlt = ({
  token,
  isSelected,
  onClick,
}: TokenItemViewProps) => {
  const { address, chainId, symbol, name, usdValue, amount } = token

  return (
    <div onClick={onClick}>
      <div className="flex justify-between py-2">
        {/* left side */}
        <div className="flex items-center gap-3">
          <TokenLogo address={address} chainId={chainId} alt={name} />

          <div className="flex flex-col justify-items-end">
            <div className="flex flex-row justify-items-end">
              <h4>
                {symbol} <span className="text-xs font-light">{name}</span>
              </h4>
            </div>

            <div className="font-normal text-xs text-gray-3">
              {amount && symbol && <>{formatTokenValue(amount, symbol)}</>}{" "}
              {usdValue ? `(${formatUSDValue(usdValue)})` : ""}
            </div>
          </div>
        </div>
        {/* right side */}

        <div className="flex justify-center items-center text-right">
          {isSelected && <BsCheckLg size={32} />}
        </div>
      </div>
    </div>
  )
}
