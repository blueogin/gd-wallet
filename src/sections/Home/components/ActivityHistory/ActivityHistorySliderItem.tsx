import Image from "next/image"
import React from "react"
import useSWRImmutable from "swr/immutable"

import { getAddressENSName } from "ethers-utils"

import { ActivityHistoryItem } from "./ActivityHistoryItem"
import { CopyButtonBW } from "@/components/Form/Button/Button"
import { Questionmark } from "@/components/Icons"
import {
  SliderRow,
  TwoElementStacked,
} from "@/components/Snippet/BottomSlider/BottomSlider"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"
import {
  formatTokenValue,
  formatUSDValue,
  truncateString,
} from "@/components/Utils/format"

export const SliderItem: React.FC<ActivityHistoryItem> = (sliderItem) => {
  const [copiedFrom, onClipboardCopyFrom] = useClipboardCopy(sliderItem.from)

  const [copiedTxHash, onClipboardCopyTxHash] = useClipboardCopy(
    sliderItem.txHash,
  )
  const { data: ens } = useSWRImmutable(
    sliderItem.to && [sliderItem.to, "sliderItemEns"],
    ([addressLike]: string) => getAddressENSName(addressLike),
  )

  const [copiedTo, onClipboardCopyTo] = useClipboardCopy(
    ens ? ens : sliderItem.to,
  )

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
            el2={formatUSDValue(
              Number(sliderItem.amount) * Number(sliderItem.priceToken),
            )}
          />
          <div>
            <Image
              className="rounded-full"
              src={sliderItem.logoURI ?? Questionmark}
              alt={sliderItem.name ?? ""}
              unoptimized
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
      <SliderRow label="Gas fee">
        <div className="font-semibold">
          <TwoElementStacked
            el1={
              <div>
                {sliderItem.gas
                  ? formatTokenValue(
                      sliderItem.gas,
                      sliderItem.nativeToken?.symbol,
                    )
                  : "N.A"}
              </div>
            }
            el2={
              sliderItem.gas
                ? formatUSDValue(
                    Number(sliderItem.gas) * Number(sliderItem.priceNative),
                  )
                : "N.A"
            }
          />
        </div>
      </SliderRow>
      <SliderRow label="TxHash">
        <div className="break-all w-44 text-xs">{sliderItem.txHash}</div>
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
