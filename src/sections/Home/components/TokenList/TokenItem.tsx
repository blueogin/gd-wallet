"use client"

import { BsCheckLg } from "react-icons/bs"

import { TokenLogo } from "@/components/TokenLogo/TokenLogo"
import { formatTokenValue } from "@/components/Utils/format"
import { useCurrency } from "@/stores/currencyStore"

import type { TokenItem } from "./types"

type TokenItemViewProps = {
  token: TokenItem
  isSelected?: boolean
  onClick?: () => void
}

export const TokenItemView = ({
  token,
  isSelected,
  onClick,
}: TokenItemViewProps) => {
  const { chainName, symbol, name, usdValue, amount, chainId, address } = token
  const { convertUsdValue } = useCurrency()

  return (
    <div onClick={onClick}>
      <div className="flex justify-between py-2">
        {/* left side */}
        <div className="flex items-center gap-3">
          <TokenLogo address={address} chainId={chainId} alt={name} />

          <div className="flex flex-col">
            <h4>{symbol}</h4>
            <h6>
              {name} ({chainName})
            </h6>
          </div>
        </div>
        {/* right side */}
        <div className="text-right">
          <div className="flex flex-col items-right">
            {isSelected && <BsCheckLg size={32} />}
            <h4>
              {amount && symbol && <>{formatTokenValue(amount, symbol)}</>}
            </h4>
            <h6>{convertUsdValue(usdValue)}</h6>
          </div>
        </div>
      </div>
    </div>
  )
}
