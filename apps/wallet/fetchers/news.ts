import { config } from "../config";
import updateQueryParams from "@/utils/updateQueryParams";

const url =
  "https://ylgfjdlgyjmdikqavpcj.supabase.co/rest/v1/rpc/default_posts_09";

export const readNewsListFetcher = async ({
  offset = 0,
  limit = 20,
  order = "timestamp.desc",
} = {}) => {
  const res = await fetch(updateQueryParams(url, { offset, limit, order }), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: config.newsStream.apiKey,
    },
    body: JSON.stringify({
      q_context: config.newsStream.context,
      q_tag: config.newsStream.tag,
    }),
  });

  if (!res.ok) return null;

  const data: NewsItemType[] = await res.json();

  return data;
};

export type NewsItemType = {
  content: {
    body: string;
    data: {
      link: string;
      picture: string;
      updated: string;
      published: string;
    };
    tags: Array<{
      slug: string;
      title: string;
    }>;
    title: string;
    context: string;
  };
};
