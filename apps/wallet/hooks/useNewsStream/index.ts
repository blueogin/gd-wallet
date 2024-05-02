import { flatten } from "lodash"
import { useCallback, useMemo } from "react"
import useSWRInfinite from "swr/infinite"

import { StreamConfig, createNewsStream } from "./stream"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { config } from "@/config"

export type NewsStreamConfig = StreamConfig & {
  pageSize: number
  initialPages: number
  topNewsCount: number
}

const { initialPages = 2, pageSize = 10 } = config.newsStream
const readNewsStream = createNewsStream(config.newsStream)

export function useNewsStream() {
  const { captureEvent } = useAnalytics()

  const { data, isLoading, size, setSize } = useSWRInfinite(
    (pageIndex, previousPageData) =>
      // is reached the end - do not load
      previousPageData && !previousPageData.length
        ? null
        : [pageIndex, "newsStream"],

    ([pageIndex]: [number, string]) =>
      readNewsStream(pageSize, pageIndex * pageSize),
    { initialSize: initialPages },
  )

  const stream = useMemo(() => flatten(data), [data])
  const loadMore = useCallback(() => {
    setSize(size + 1)
  }, [size, setSize])

  const isLoadingMore =
    isLoading ||
    (size > 0 && data !== undefined && typeof data[size - 1] === "undefined")
  const hasMore = data ? data[data.length - 1]?.length === pageSize : false

  const newsList = useMemo(
    () =>
      (stream ?? []).map(
        ({ id, link, title, content, picture, published, origin }) => ({
          id,
          origin,
          url: link,
          headline: title,
          imageCID: picture,
          description: content,
          timeStamp: new Date(published),
          onClick: () =>
            captureEvent({
              type: AnalyticsEventTypes.NewsItemClicked,
              url: link,
            }),
        }),
      ),
    [stream, captureEvent],
  )

  return { newsList, loadMore, isLoading, isLoadingMore, hasMore }
}
