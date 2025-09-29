import { cache } from "react"
import "server-only"

import { newsStreamConfig } from "@/configServerless"

export const revalidate = 3600

//Explicitly cache, since this component uses a Post request
export const readNewsListFetcher = cache(
  async ({ offset = 0, limit = 20, order = "timestamp.desc" } = {}) => {
    const urlObj = new URL(
      "https://ylgfjdlgyjmdikqavpcj.supabase.co/rest/v1/rpc/default_posts_09",
    )
    urlObj.searchParams.set("offset", offset.toString())
    urlObj.searchParams.set("limit", limit.toString())
    urlObj.searchParams.set("order", order)

    const res = await fetch(urlObj, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: newsStreamConfig.apiKey,
      },
      body: JSON.stringify({
        q_context: newsStreamConfig.context,
        q_tag: newsStreamConfig.tag,
      }),
    })

    if (!res.ok) return null

    const data: NewsItemType[] = await res.json()

    return data
  },
)

export type NewsItemType = {
  content: {
    body: string
    data: {
      link: string
      picture: string
      updated: string
      published: string
    }
    tags: Array<{
      slug: string
      title: string
    }>
    title: string
    context: string
  }
}
