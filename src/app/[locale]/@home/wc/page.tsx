"use client"

import { useMountEffect } from "@react-hookz/web"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect } from "react"

import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { SupportedLocales, localeKey } from "@/translations"
import {
  RequestIdInSessionStorage,
  setAppKitSessionInfo,
  setUriInStorage,
} from "@/utils/reownAppKitWrapper"

const defaultLocale: SupportedLocales = "en"

function Redirect() {
  const searchParams = useSearchParams()
  const router = useRouter()

  useMountEffect(() => {
    const uri = searchParams.get("uri")
    const requestId = searchParams.get("requestId")
    const sessionTopic = searchParams.get("sessionTopic")

    if (uri) {
      setUriInStorage(uri)
    }
    if (requestId && sessionTopic) {
      const request: RequestIdInSessionStorage = {
        requestId: requestId,
        sessionTopic: sessionTopic,
      }
      setAppKitSessionInfo(request)
    }
  })

  useEffect(() => {
    const locale = window.sessionStorage.getItem(localeKey) ?? defaultLocale
    router.replace(`/${locale}`, { scroll: false })
  }, [router])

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
