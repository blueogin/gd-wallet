import Image from "next/image"
import type { JSX } from "react"

import { getChainName } from "@/chain/chains"
import { Questionmark } from "@/components/Icons"
import { formatTokenValue, truncateString } from "@/components/Utils/format"
import type { TokenInfo } from "@/tokens/types"

export type ActivityHistoryItem = {
  chainId: number
  logoURI?: string
  symbol: string
  name: string
  amount: string
  direction: "incoming" | "outgoing"
  label: string
  timeStamp: Date
  from: string
  to: string
  gas?: string
  txHash: string
  nativeToken?: TokenInfo
  priceNative?: string
  priceToken?: string
  incoming: boolean
  showChainName: boolean
}

type ActivityHistoryItemProps = {
  historyItem: ActivityHistoryItem
  onClick: () => void
}

function formatTokenValueStr(
  amount: string,
  symbol: string,
  isIncoming: boolean,
): JSX.Element {
  const tokenValueStr = formatTokenValue(amount, symbol)
  const [integerPart, decimalPart] = tokenValueStr.split(".")
  const sign = isIncoming ? "+" : "-"
  const color = isIncoming
    ? "text-goodwallet-pnl-green"
    : "text-goodwallet-pnl-red"

  return (
    <span className={color}>
      {sign}
      <span>{integerPart}</span>
      {decimalPart && <span className="text-xs">.{decimalPart}</span>}
    </span>
  )
}

export const ActivityHistoryItem = ({
  historyItem,
  onClick,
}: ActivityHistoryItemProps) => {
  const {
    chainId,
    logoURI,
    symbol,
    name,
    label,
    timeStamp,
    amount,
    incoming,
    showChainName,
  } = historyItem

  return (
    <div className="flex justify-between py-2 cursor-pointer" onClick={onClick}>
      {/* left side */}
      <div className="flex items-center gap-3">
        <Image
          className="rounded-full"
          src={logoURI ?? Questionmark}
          alt={name ?? ""}
          unoptimized
          width={32}
          height={32}
        />

        <div className="flex flex-col">
          <span className="text-base font-semibold">{name}</span>
          <h6 className="text-[#999]">
            {truncateString(label, 10)}
            {showChainName && ` (${getChainName(chainId)})`}
          </h6>
        </div>
      </div>
      {/* right side */}
      <div className="text-right">
        <div className={"flex flex-col items-right"}>
          <h4>{amount && formatTokenValueStr(amount, symbol, incoming)}</h4>
          <h6 className="text-[#999]">{timeStamp.toLocaleString()}</h6>
        </div>
      </div>
    </div>
  )
}
