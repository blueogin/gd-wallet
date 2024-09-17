import React, { useCallback } from "react"
import Jazzicon, { jsNumberForAddress } from "react-jazzicon"

import { truncateString } from "@/components/Utils/format"

export type HistoryItem = { address: string; ens?: string }

type HistoryItemProps = HistoryItem & {
  setTo: (str: string) => void
}

export type RecentHistoryProps = {
  setTo: HistoryItemProps["setTo"]
  historyList: HistoryItem[]
}

const HistoryItem = ({ address, ens, setTo }: HistoryItemProps) => {
  const onClick = useCallback(() => {
    const addressLike = ens ? ens : address
    setTo(addressLike)
  }, [ens, address, setTo])

  const textColor = ens && "text-gray-7"

  return (
    <li className="border-b border-gray-5">
      <div className="flex justify-between py-4">
        <div
          className="flex items-center gap-x-2.5 flex-grow"
          onClick={onClick}
        >
          <Jazzicon diameter={32} seed={jsNumberForAddress(address)} />

          <div className="flex flex-col">
            <div>{ens}</div>
            <div className={"text-xs flex-grow " + textColor}>
              {truncateString(address, 14, 14)}
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

export const RecentHistory = ({ historyList, setTo }: RecentHistoryProps) => (
  <ul>
    {historyList.map((item, index) => (
      <HistoryItem
        address={item.address}
        ens={item.ens}
        setTo={setTo}
        key={index}
      />
    ))}
  </ul>
)
