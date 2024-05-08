"use client"

import React, { Children, useState } from "react"
import type { PropsWithChildren, ReactElement } from "react"

import { useTranslation } from "translations"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"

type TabProps = PropsWithChildren<{
  disabled?: boolean
  tabId: "crypto" | "activity" | "news"
}>

export const Tab = ({ children }: TabProps) => children

export const Tabs = ({ children }: PropsWithChildren) => {
  const childrenArray = Children.toArray(children) as ReactElement[]
  const [activeTabId, setActiveTabId] = useState(childrenArray[0]?.props?.tabId)

  const activeChild = childrenArray.find(
    ({ props }) => props.tabId === activeTabId,
  )

  const { translations } = useTranslation()
  const { captureEvent } = useAnalytics()

  const eventType = {
    crypto: AnalyticsEventTypes.CryptoTabSelected,
    activity: AnalyticsEventTypes.ActivityHistoryTabSelected,
    news: AnalyticsEventTypes.NewsTabSelected,
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex">
        {childrenArray.map((child: ReactElement) => {
          const { disabled, tabId }: TabProps = child.props
          const label = translations?.home[tabId]

          return (
            <button
              key={tabId}
              className={`relative flex-1 font-extrabold py-2 ${
                activeTabId === tabId ? "text-base" : "text-gray-4"
              } `}
              onClick={(e) => {
                if (disabled) return
                if (activeTabId !== tabId) {
                  setActiveTabId(tabId)
                  captureEvent({ type: eventType[tabId] as any })
                }

                e.preventDefault()
              }}
            >
              <div
                className={`absolute bottom-0 left-0 w-full h-px ${
                  activeTabId === tabId
                    ? "bg-gradient-to-l from-goodwallet-gradient-from to-goodwallet-gradient-to"
                    : ""
                }`}
              ></div>
              {label}
            </button>
          )
        })}
      </div>
      <div className="py-4">{activeChild}</div>
    </div>
  )
}
