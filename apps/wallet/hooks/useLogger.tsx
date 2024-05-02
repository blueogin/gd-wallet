import { memoize } from "lodash"
import { usePathname, useSearchParams } from "next/navigation"
import { useMemo } from "react"

import logger from "logger"

const craftLogger = memoize((fromPath: string) =>
  logger.child({ from: fromPath }),
)

export const useLogger = () => {
  const pathname = usePathname()
  const search = useSearchParams()

  const loggerPath = useMemo(
    () => `${pathname}?${search.toString()}`,
    [pathname, search],
  )

  // already memoized
  return craftLogger(loggerPath)
}
