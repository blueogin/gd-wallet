import React from "react"

import { NewsItemWithLink } from "./NewsItemWithLink"
import { readNewsListFetcher } from "./readNewsListFetcher"

export async function News() {
  const newsList = await readNewsListFetcher()

  if (!newsList) return null

  return newsList.map((newsItem) => (
    <NewsItemWithLink key={newsItem.content.data.link} newsItem={newsItem} />
  ))
}
