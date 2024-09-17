"use client"

import Link from "next/link"

import { NewsItem } from "./NewsItem"
import { NewsItemType } from "./readNewsListFetcher"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"

export function NewsItemWithLink(props: { newsItem: NewsItemType }) {
  const { newsItem } = props
  const { captureEvent } = useAnalytics()

  return (
    <Link
      onClick={() => {
        captureEvent({
          type: AnalyticsEventTypes.NewsItemClicked,
          url: newsItem.content.data.link,
        })
      }}
      href={newsItem.content.data.link}
      target="_blank"
    >
      <NewsItem newsItem={newsItem} />
    </Link>
  )
}
