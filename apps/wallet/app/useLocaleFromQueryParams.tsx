import { useSearchParams } from "next/navigation"

import { isSupportedLocale } from "translations"

export const useLocaleFromQueryParams = () => {
  const queryParams = useSearchParams()

  const queryParamsLocale = queryParams.get("lang") // Delta redirects with a "lang" query param
  if (queryParamsLocale && isSupportedLocale(queryParamsLocale)) {
    return { locale: queryParamsLocale }
  }
  return { locale: undefined }
}
