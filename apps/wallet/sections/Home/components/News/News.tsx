import React from "react"

import { NewsItem } from "./NewsItem"
import { readNewsListFetcher } from "./readNewsListFetcher"

export async function News() {
  const newsList = await readNewsListFetcher()

  if (!newsList) return null

  return newsList.map((newsItem) => (
    <NewsItem key={newsItem.content.data.link} newsItem={newsItem} />
  ))
}
