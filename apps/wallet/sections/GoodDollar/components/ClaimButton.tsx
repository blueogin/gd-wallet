import { useCallback, useEffect, useState } from "react"

import { useTranslation } from "translations"

import Countdown from "./Countdown"

type ClaimButtonProps = {
  isReadyToClaim: boolean
  disabled: boolean
  getNextClaimDate: () => Promise<Date>
  onClaim: () => void
}

export const ClaimButton = ({
  isReadyToClaim,
  disabled,
  getNextClaimDate,
  onClaim,
}: ClaimButtonProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const [nextClaim, setNextClaim] = useState<Date>()

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>

    getNextClaimDate().then((currentDate) => {
      const fetchNextAndUpdate = async () => {
        const nextDate = await getNextClaimDate()
        if (nextDate.getTime() !== currentDate.getTime()) {
          setNextClaim(nextDate)
          return
        }
        timeout = setTimeout(fetchNextAndUpdate, 1000)
      }

      setNextClaim(currentDate)

      const msUntilNextClaim = currentDate.getTime() - Date.now()
      if (msUntilNextClaim > 0) {
        timeout = setTimeout(fetchNextAndUpdate, msUntilNextClaim + 1000)
      }
    })

    return () => {
      if (timeout) {
        clearTimeout(timeout)
      }
    }
  }, [getNextClaimDate])

  const handleClaim = useCallback(() => {
    if (isReadyToClaim) {
      onClaim()
    }
  }, [onClaim, isReadyToClaim])

  const claimGradientColor =
    isReadyToClaim && !disabled
      ? "from-goodwallet-gradient-from to-goodwallet-gradient-to"
      : "from-gray-600 to-gray-600"

  const text = isReadyToClaim
    ? goodDollarTranslations.claim
    : nextClaim && (
        <div className="font-[Menlo]">
          <Countdown nextClaim={nextClaim} />
        </div>
      )

  return (
    <button
      className="relative cursor-pointer"
      onClick={handleClaim}
      disabled={disabled}
    >
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="bg-black p-px w-40 h-40 relative -z-9 rounded-full">
          <div
            className={`absolute -inset-px rounded-full bg-gradient-to-b ${claimGradientColor} -z-1`}
          ></div>
          <div className="absolute inset-0 bg-black rounded-full"></div>
          <div
            className={`bg-gradient-to-b ${claimGradientColor} blur-xl absolute -z-10 stick-to-parent rounded-full`}
          />
        </div>
      </div>
      <div className="flex flex-col relative z-0">
        <h2
          className={`text-center ${disabled ? "text-gray-600" : "text-gradient-color"} font-bold h-[32px]`}
        >
          {text}
        </h2>
      </div>
    </button>
  )
}
