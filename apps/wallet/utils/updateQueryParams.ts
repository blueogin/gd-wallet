export default function updateQueryParams(
  url: string,
  params: Record<string, string | number>,
) {
  const urlObj = new URL(url);

  for (const key in params) {
    urlObj.searchParams.set(key, params[key].toString());
  }

  return urlObj.toString();
}
