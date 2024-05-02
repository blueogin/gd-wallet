import { useEffect } from "react"

export const useTimeout = (callback: () => unknown, ms: number) => {
  useEffect(() => {
    const timeoutId = setTimeout(callback, ms)

    return () => clearTimeout(timeoutId)
  }, [])
}
