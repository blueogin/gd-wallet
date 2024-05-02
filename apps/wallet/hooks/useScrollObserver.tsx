import { RefObject, useCallback, useEffect, useState } from "react"

export function useScrollObserver(ref: RefObject<HTMLElement>) {
  const [hasScrolledPast, setHasScrolledPast] = useState(false)

  const handleScroll = useCallback(
    ([entry]: IntersectionObserverEntry[]) => {
      const isNotIntersecting = !entry.isIntersecting
      if (hasScrolledPast !== isNotIntersecting) {
        setHasScrolledPast(isNotIntersecting)
      }
    },
    [hasScrolledPast],
  )

  useEffect(() => {
    let currentRef = null
    const observer = new IntersectionObserver(handleScroll, { threshold: [1] })

    if (ref.current) {
      observer.observe(ref.current)
      currentRef = ref.current
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [ref, handleScroll])

  return { hasScrolledPast }
}
