import React, { useEffect, useRef } from "react"

import { config } from "../../config"
import { useNewsStream } from "../../hooks/useNewsStream"
import { useScrollObserver } from "../../hooks/useScrollObserver"
import { Fallback } from "../Snippet/Fallback"
import { LoadingSpinner } from "../Snippet/LoadingSpinner"
import { NewsItemProps, TopNewsItem } from "./NewsItem"

const { ipfs } = config
const { ipfsGateways } = ipfs

export const News = () => {
  const { newsList, loadMore, isLoading, isLoadingMore, hasMore } =
    useNewsStream()

  const observerTarget = useRef(null)
  const { hasScrolledPast } = useScrollObserver(observerTarget)

  useEffect(() => {
    if (hasScrolledPast) {
      loadMore()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasScrolledPast])

  return (
    <Fallback showLoading={isLoading}>
      <div>
        {newsList.map((newsItem: NewsItemProps, index: number) => (
          <div key={index} className="pb-6">
            <TopNewsItem gateways={ipfsGateways} {...newsItem} />
          </div>
        ))}
        {isLoadingMore && hasMore && (
          <div className="pt-4">
            <LoadingSpinner size={42} />{" "}
          </div>
        )}
        <div ref={observerTarget} />
      </div>
    </Fallback>
  )
}
