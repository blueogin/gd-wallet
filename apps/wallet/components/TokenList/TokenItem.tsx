"use client"

import Image from "next/image"
import { MdCheck } from "react-icons/md"

import QuestionMarkIcon from "../Icons/questionmark.png"
import { formatTokenValue, formatUSDValue } from "../Utils/format"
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
  const { chainName, symbol, name, usdValue, amount, logoURI } = token

  return (
    <div onClick={onClick}>
      <div className="flex justify-between py-2">
        {/* left side */}
        <div className="flex items-center gap-3">
          <Image
            className="rounded-full"
            src={logoURI ?? QuestionMarkIcon}
            alt={name ?? ""}
            unoptimized
            width={32}
            height={32}
          />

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
            {isSelected && <MdCheck size={32} />}
            <h4>
              {amount && symbol && <>{formatTokenValue(amount, symbol)}</>}
            </h4>
            <h6>{usdValue ? formatUSDValue(usdValue) : ""}</h6>
          </div>
        </div>
      </div>
    </div>
  )
}
