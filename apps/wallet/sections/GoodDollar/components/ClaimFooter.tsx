import { useTranslation } from "translations"

import { formatValue } from "@/components/Utils/format"

type DailyClaimStats = {
  dailyNumberOfClaimers: number
  dailyClaimedAmount: number
  dailyTotalAmount: number
}

type ClaimFooterProps = {
  dailyStats: DailyClaimStats
}

export const ClaimFooter = ({ dailyStats }: ClaimFooterProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  return (
    <div className="text-center text-gray-5 text-sm">
      <div>{goodDollarTranslations.today}</div>
      <div className="px-16 leading-[17px]">
        <span className="text-gray-7">
          {formatValue(dailyStats.dailyNumberOfClaimers, {
            precision: 2,
            useLargeNumberFormat: true,
          })}
        </span>{" "}
        {goodDollarTranslations.claimersReceived}{" "}
        <span className="text-gray-7">
          {formatValue(dailyStats.dailyClaimedAmount, {
            precision: 2,
            useLargeNumberFormat: true,
          })}{" "}
          G$
        </span>{" "}
        {goodDollarTranslations.outOf}{" "}
        <span className="text-gray-7">
          {formatValue(dailyStats.dailyTotalAmount, {
            precision: 2,
            useLargeNumberFormat: true,
          })}{" "}
          G$
        </span>{" "}
        {goodDollarTranslations.available}
      </div>
    </div>
  )
}
