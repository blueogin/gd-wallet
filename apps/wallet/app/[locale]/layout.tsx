"use client"

import { useEffect, useState } from "react"

import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { useSessionContext } from "@/login"

export default function Layout({
  login,
  home,
}: {
  login: React.ReactNode
  home: React.ReactNode
}) {
  const { signer, isLoading: sessionIsLoading } = useSessionContext()

  const [isFirstMount, setIsFirstMount] = useState(true)
  useEffect(() => setIsFirstMount(false), [])
  const isLoading = isFirstMount || sessionIsLoading

  if (isLoading) {
    return (
      <div className="h-screen">
        <LoadingSpinner />
      </div>
    )
  }

  if (signer) {
    return home
  } else {
    return login
  }
}
