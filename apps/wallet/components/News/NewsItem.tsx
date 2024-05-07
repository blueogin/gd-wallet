"use client";

import Link from "next/link";

import { config } from "../../config";
import { IPFSImage } from "../Utils/Components/IPFSImage";
import { useAnalytics } from "@/analytics/useAnalytics";
import { AnalyticsEventTypes } from "@/analytics/types";

import type { NewsItemType } from "@/fetchers/news";

const { ipfs } = config;
const { ipfsGateways } = ipfs;

export function NewsItem(props: { newsItem: NewsItemType }) {
  const { newsItem } = props;
  const { captureEvent } = useAnalytics();

  return (
    <Link
      onClick={() => {
        captureEvent({
          type: AnalyticsEventTypes.NewsItemClicked,
          url: newsItem.content.data.link,
        });
      }}
      href={newsItem.content.data.link}
      target="_blank"
    >
      <div className="flex flex-col gap-y-2 pb-6">
        <IPFSImage
          className="relative rounded-xl w-full h-32 object-cover "
          src={newsItem.content.data.picture}
          gw={ipfsGateways}
          alt={newsItem.content.title}
          width="0"
          height="0"
          layout="responsive"
          unoptimized
        />
        <h3>{newsItem.content.title}</h3>
        <h6>{newsItem.content.body}</h6>
        <div className="flex gap-1">
          <h6 className="rounded bg-gray-5 text-black font-bold px-1">
            {newsItem.content.tags?.[0]?.title}
          </h6>
          <h6 className="text-gray-4">
            {Intl.DateTimeFormat("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            }).format(new Date(newsItem.content.data.published))}
          </h6>
        </div>
      </div>
    </Link>
  );
}
