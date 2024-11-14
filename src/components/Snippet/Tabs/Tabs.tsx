"use client"

import React, { Children, useState } from "react"
import type { PropsWithChildren, ReactElement } from "react"

import { useTranslation } from "translations"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { contentSizes } from "@/ui/global-styles"

type TabsProps = PropsWithChildren<{
  activeTab?: string
}>

type TabProps = PropsWithChildren<{
  disabled?: boolean
}> &
  (
    | {
        tabPage: "home"
        tabId: "crypto" | "activity" | "news"
      }
    | {
        tabPage: "legal"
        tabId: "terms" | "privacy"
      }
  )

const eventType = {
  crypto: AnalyticsEventTypes.CryptoTabSelected,
  activity: AnalyticsEventTypes.ActivityHistoryTabSelected,
  news: AnalyticsEventTypes.NewsTabSelected,
  terms: AnalyticsEventTypes.TermsOfUseTabSelected,
  privacy: AnalyticsEventTypes.PrivacyPolicyTabSelected,
} as const

export const Tab = ({ children }: TabProps) => children

export const Tabs = ({ children, activeTab }: TabsProps) => {
  const childrenArray = Children.toArray(children) as ReactElement[]
  const defaultTab =
    childrenArray.find(({ props }) => props.tabId === activeTab) ??
    childrenArray[0]
  const [activeTabId, setActiveTabId] = useState(defaultTab.props.tabId)

  const activeChild = childrenArray.find(
    ({ props }) => props.tabId === activeTabId,
  )

  const tabRatio = 100 / childrenArray.length
  const indexOfSelected = childrenArray.findIndex(
    ({ props }) => props.tabId === activeTabId,
  )

  const { translations } = useTranslation()
  const legalTranslations = translations.legal
  const homeTranslations = translations.home

  const { captureEvent } = useAnalytics()

  return (
    <div className="flex flex-col h-full">
      <div
        style={{
          width: "100vw",
          maxWidth: contentSizes["--max-content-width"],
          transform: "translateX(-24px)",
          userSelect: "none",
          display: "flex",
          position: "relative",
        }}
      >
        {childrenArray.map((child: ReactElement) => {
          const { disabled, tabPage, tabId }: TabProps = child.props
          //TODO How can we better narrow these types?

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
                  captureEvent({ type: eventType[tabId] })
                }

                e.preventDefault()
              }}
            >
              {tabPage === "home"
                ? homeTranslations[tabId]
                : legalTranslations[tabId]}
            </button>
          )
        })}
        <div
          className="absolute bottom-0 h-px"
          style={{
            backgroundColor: "rgba(33, 33, 33, 1)",
            width: "100%",
          }}
        />
        <div
          className="absolute bottom-0 h-px bg-gradient-to-l from-goodwallet-gradient-from to-goodwallet-gradient-to"
          style={{
            left: `${tabRatio * indexOfSelected}%`,
            width: `${tabRatio}%`,
            transition: "left 0.3s",
          }}
        />
      </div>
      <div className="py-4">{activeChild}</div>
    </div>
  )
}
