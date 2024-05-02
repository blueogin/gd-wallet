"use client"

import { useRouter } from "next/navigation"
import { useCallback } from "react"

export const useRouteTransition = (path: string) => {
  const router = useRouter()

  return useCallback(() => router.push(path, { scroll: false }), [path, router])
}
