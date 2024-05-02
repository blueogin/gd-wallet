"use client"

import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { useSessionContext } from "@/login"

export default function Layout({
  login,
  home,
}: {
  login: React.ReactNode
  home: React.ReactNode
}) {
  const { signer, isLoading } = useSessionContext()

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
