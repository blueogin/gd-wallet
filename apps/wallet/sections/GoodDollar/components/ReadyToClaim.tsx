import { getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import { EligibleClaim, formatOptions } from "../GoodDollarView"
import { formatValue } from "@/components/Utils/format"

type ReadyToClaimProps = {
  claimableAmounts: EligibleClaim[]
}

export const ReadyToClaim = ({ claimableAmounts }: ReadyToClaimProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  const claimableAmountSum = claimableAmounts.reduce(
    (acc, item) => acc + item.amount,
    0,
  )
  const claimableUbiAmounts = claimableAmounts.filter((c) => c.type === "daily")
  const claimableOneTimeAmounts = claimableAmounts.filter(
    (c) => c.type === "oneTime",
  )

  return (
    <>
      <div className="text-base text-gray-5">
        {goodDollarTranslations.readyToClaim}
      </div>
      <div className="text-5xl">
        <span className="text-white font-semibold">
          {formatValue(claimableAmountSum, formatOptions)}
        </span>{" "}
        <span className="text-gray-5">G$</span>
      </div>
      <div className="text-base text-gray-5">
        {claimableUbiAmounts.map((item, index) => (
          <span key={index}>
            <span className="text-white">
              {formatValue(item.amount, formatOptions)}
            </span>{" "}
            {`G$ ${getChainName(item.chainId)}`}
            {index < claimableUbiAmounts.length - 1 && " · "}
          </span>
        ))}
      </div>
      <div className="text-base text-gradient-color font-bold">
        {claimableOneTimeAmounts.length > 0 && `+ Reward `}
        {claimableOneTimeAmounts.map((item, index) => (
          <span key={index}>
            <span>{formatValue(item.amount, formatOptions)}</span>{" "}
            {`G$ ${getChainName(item.chainId)}!`}
            {index < claimableOneTimeAmounts.length - 1 && " · "}
          </span>
        ))}
      </div>
    </>
  )
}
