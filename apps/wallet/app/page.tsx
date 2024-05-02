"use client"

import { useRouter } from "next/navigation"
import { Suspense, useEffect } from "react"

import { SupportedLocales } from "translations"

import { useLocaleFromQueryParams } from "./useLocaleFromQueryParams"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"

const defaultLocale: SupportedLocales = "en"

function Redirect() {
  const router = useRouter()
  const { locale } = useLocaleFromQueryParams()

  // Redirect to locale from query params, if present, otherwise go to default locale
  useEffect(() => {
    if (locale !== undefined) {
      router.replace(`/${locale}`, { scroll: false })
    } else {
      router.replace(`/${defaultLocale}`, { scroll: false })
    }
  }, [locale, router])

  return (
    <div className="h-screen">
      <LoadingSpinner />
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Redirect />
    </Suspense>
  )
}
