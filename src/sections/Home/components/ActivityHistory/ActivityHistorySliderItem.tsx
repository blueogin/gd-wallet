import type React from "react"
import Image from "next/image"
import useSWRImmutable from "swr/immutable"

import { formatUnits } from "ethers-utils"
import { AVAILABLE_CHAINS, toExplorerUrl } from "@/chain/chains"
import { getChainProvider } from "@/chain/provider/provider"
import { CopyButtonBW } from "@/components/Form/Button/Button"
import { formatTokenValue, truncateString } from "@/components/Utils/format"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"
import { config } from "@/config"
import { useCurrency } from "@/stores/currencyStore"
import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import type { ActivityHistoryItem } from "./ActivityHistoryItem"

export async function getTransactionGasPrice([txHash, chainId]: [
  string,
  number,
]): Promise<number | null> {
  const url = config.rpcUrls[chainId]
  if (!url) return null
  if (!url.includes("alchemy")) return null
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getTransactionByHash",
      params: [txHash],
    }),
  })
  const json = await res.json()
  // Return the numeric value of gasPrice if present.
  return json.result && json.result.gasPrice
    ? parseInt(json.result.gasPrice, 16)
    : null
}

export const SliderItem: React.FC<ActivityHistoryItem> = (sliderItem) => {
  const [copiedFrom, onClipboardCopyFrom] = useClipboardCopy(sliderItem.from)
  const [copiedTxHash, onClipboardCopyTxHash] = useClipboardCopy(
    sliderItem.txHash,
  )
  const { data: ens } = useSWRImmutable(
    sliderItem.to && [sliderItem.to, "sliderItemEns"],
    ([addressLike]: string) =>
      getChainProvider(sliderItem.chainId).getNameForAddress(addressLike),
  )

  const [copiedTo, onClipboardCopyTo] = useClipboardCopy(
    ens ? ens : sliderItem.to,
  )

  // Get the convertUsdValue function from the currency store
  const { convertUsdValue } = useCurrency()

  // Fetch gas price using the transaction hash and chainId only if sliderItem.gas is not provided.
  const { data: fetchedGas } = useSWRImmutable(
    sliderItem.gas ? null : [sliderItem.txHash, sliderItem.chainId],
    getTransactionGasPrice,
  )

  // If sliderItem.gas exists, use it; otherwise convert fetchedGas using the native token decimals.
  const displayedGasFee =
    sliderItem.gas ??
    (fetchedGas && formatUnits(fetchedGas, sliderItem.nativeToken?.decimals))

  const chain = AVAILABLE_CHAINS.get(sliderItem.chainId)

  return (
    <div className="divide-y divide-gray-2 px-1 text-sm">
      <SliderRow label="Type">{truncateString(sliderItem.label, 20)}</SliderRow>
      <SliderRow label="Date">
        <TwoElementStacked
          el1={sliderItem.timeStamp.toLocaleDateString()}
          el2={sliderItem.timeStamp.toLocaleTimeString()}
        />
      </SliderRow>
      <SliderRow label="Amount">
        <div className="flex gap-x-2 font-semibold">
          <TwoElementStacked
            el1={formatTokenValue(sliderItem.amount, sliderItem.symbol)}
            el2={convertUsdValue(
              Number(sliderItem.amount) * Number(sliderItem.priceToken),
            )}
          />
          <div>
            <Image
              className="rounded-full"
              src={`/api/tokens/${sliderItem.tokenAddress}/${sliderItem.chainId}/logo`}
              alt={sliderItem.name ?? ""}
              unoptimized
              blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
              placeholder="blur"
              width={32}
              height={32}
            />
          </div>
        </div>
      </SliderRow>
      <SliderRow label="From">
        <div>{truncateString(sliderItem.from, 12, 4)} </div>
        <div>
          <CopyButtonBW onClick={onClipboardCopyFrom} disabled={copiedFrom} />
        </div>
      </SliderRow>
      <SliderRow label="To">
        <div>{ens ? ens : truncateString(sliderItem.to, 12, 4)}</div>
        <div>
          <CopyButtonBW onClick={onClipboardCopyTo} disabled={copiedTo} />
        </div>
      </SliderRow>
      {displayedGasFee ? (
        <SliderRow label="Gas fee">
          <div className="font-semibold">
            <TwoElementStacked
              el1={formatTokenValue(
                displayedGasFee,
                sliderItem.nativeToken?.symbol,
              )}
              el2={convertUsdValue(
                Number(displayedGasFee) * Number(sliderItem.priceNative),
              )}
            />
          </div>
        </SliderRow>
      ) : null}
      <SliderRow label="TxHash">
        <a
          className="break-all w-44 text-xs"
          href={toExplorerUrl(sliderItem.txHash, chain?.id)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {truncateString(sliderItem.txHash, 20, 20)}
        </a>
        <div className="h-8 w-8">
          <CopyButtonBW
            onClick={onClipboardCopyTxHash}
            disabled={copiedTxHash}
          />
        </div>
      </SliderRow>
    </div>
  )
}

export const SliderRow = ({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) => {
  return (
    <div className="flex items-center justify-between gap-x-6 py-2">
      <div className="text-gray-5">{label}</div>
      <div className="flex flex-wrap gap-x-2 items-center text-right">
        {children}
      </div>
    </div>
  )
}

export const TwoElementStacked = ({
  el1,
  el2,
}: {
  el1: React.ReactNode
  el2: React.ReactNode
}) => {
  return (
    <div className="flex flex-col">
      <div>{el1}</div>
      <div className="text-gray-5 text-right text-xs">{el2}</div>
    </div>
  )
}
