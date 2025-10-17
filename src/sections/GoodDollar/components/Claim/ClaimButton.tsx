import { useCallback } from "react"

import { useTranslation } from "translations"

import Countdown from "./Countdown"

type ClaimButtonProps = {
  hasClaims: boolean
  claimsOutOfGas: boolean
  nextClaimDate?: Date
  onClaim: () => void
}

export const ClaimButton = ({
  hasClaims,
  claimsOutOfGas,
  nextClaimDate,
  onClaim,
}: ClaimButtonProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  const handleClaim = useCallback(() => {
    if (hasClaims) {
      onClaim()
    }
  }, [onClaim, hasClaims])

  const claimGradientColor =
    hasClaims && !claimsOutOfGas
      ? "from-goodwallet-gradient-from to-goodwallet-gradient-to"
      : "from-gray-600 to-gray-600"

  const text = hasClaims ? (
    <span className={claimsOutOfGas ? "text-gray-600" : "text-gradient-color"}>
      {goodDollarTranslations.claim}
    </span>
  ) : (
    <div className="text-gradient-color font-[Menlo]">
      <Countdown nextClaim={nextClaimDate ?? new Date()} />
    </div>
  )

  return (
    <button
      className="relative cursor-pointer"
      onClick={handleClaim}
      disabled={claimsOutOfGas}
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
        <h2 className={`text-center font-bold h-[32px]`}>{text}</h2>
      </div>
    </button>
  )
}
