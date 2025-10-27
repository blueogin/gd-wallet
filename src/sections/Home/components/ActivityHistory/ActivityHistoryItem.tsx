import type { JSX } from "react"
import Image from "next/image"

import { getChainName } from "@/chain/chains"
import { formatTokenValue, truncateString } from "@/components/Utils/format"
import type { TokenInfo } from "@/tokens/types"
import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

export type ActivityHistoryItem = {
  chainId: number
  symbol: string
  name: string
  tokenAddress: string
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
    symbol,
    name,
    label,
    timeStamp,
    amount,
    incoming,
    showChainName,
    tokenAddress,
  } = historyItem

  return (
    <div className="flex justify-between py-2 cursor-pointer" onClick={onClick}>
      {/* left side */}
      <div className="flex items-center gap-3">
        <Image
          className="rounded-full"
          src={`/api/tokens/${tokenAddress}/${chainId}/logo`}
          alt={name ?? ""}
          unoptimized
          width={32}
          height={32}
          blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
          placeholder="blur"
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
