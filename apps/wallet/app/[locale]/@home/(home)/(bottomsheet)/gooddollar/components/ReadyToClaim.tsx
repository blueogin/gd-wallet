import { getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import { ChainId } from "../hooks/types"
import { formatValue } from "@/components/Utils/format"

type ClaimableAmount = {
  amount: number
  chainId: ChainId
}

type ReadyToClaimProps = {
  claimableAmounts: ClaimableAmount[]
}

export const ReadyToClaim = ({ claimableAmounts }: ReadyToClaimProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  const claimableAmountSum = claimableAmounts.reduce(
    (acc, item) => acc + item.amount,
    0,
  )

  return (
    <>
      <div className="text-base text-gray-5">
        {goodDollarTranslations.readyToClaim}
      </div>
      <div className="text-5xl">
        <span className="text-white font-semibold">
          {formatValue(claimableAmountSum, { precision: 2 })}
        </span>{" "}
        <span className="text-gray-5">G$</span>
      </div>
      <div className="text-base text-gray-5">
        {claimableAmounts.map((item, index) => (
          <span key={index}>
            <span className="text-white">
              {formatValue(item.amount, { precision: 2 })}
            </span>{" "}
            {`G$ ${getChainName(item.chainId)}`}
            {index < claimableAmounts.length - 1 && " · "}
          </span>
        ))}
      </div>
    </>
  )
}
