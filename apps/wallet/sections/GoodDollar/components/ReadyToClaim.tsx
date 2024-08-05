import { useState } from "react"
import { IoWarning } from "react-icons/io5"

import { getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import { EligibleClaimWithGas, formatOptions } from "../GoodDollarView"
import { formatValue } from "@/components/Utils/format"
import Drawer from "@/ui/drawer/Drawer"

type ReadyToClaimProps = {
  claimableAmounts: EligibleClaimWithGas[]
}

export const ReadyToClaim = ({ claimableAmounts }: ReadyToClaimProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const [isDrawerOpen, setDrawerOpen] = useState(false)

  const claimableAmountSum = claimableAmounts.reduce(
    (acc, item) => acc + (item.sufficientGas ? item.amount : 0),
    0,
  )

  const claimableUbiAmounts = claimableAmounts.filter((c) => c.type === "daily")
  const showInsufficientGasWarningUbi = claimableUbiAmounts.find(
    (c) => !c.sufficientGas,
  )

  const claimableOneTimeAmounts = claimableAmounts.filter(
    (c) => c.type === "oneTime",
  )
  const showInsufficientGasWarningOneTimeReward = claimableOneTimeAmounts.find(
    (c) => !c.sufficientGas,
  )

  return (
    <>
      <div className="text-base text-gray-5">
        {claimableAmountSum > 0
          ? goodDollarTranslations.readyToClaim
          : "Unable to claim"}
      </div>

      <div className="text-5xl">
        <span
          className={`${claimableAmountSum > 0 ? "text-white" : "text-gray-5"} font-semibold `}
        >
          {formatValue(claimableAmountSum, formatOptions)}
        </span>{" "}
        <span className="text-gray-5">G$</span>
      </div>

      <div
        className="text-base text-gray-5"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "4px",
        }}
      >
        {claimableUbiAmounts.map((item, index) => (
          <span
            key={index}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span
              className={`${item.sufficientGas ? "text-white" : "text-gray-5 line-through"} `}
            >
              {formatValue(item.amount, formatOptions)}{" "}
              {`G$ ${getChainName(item.chainId)}`}
            </span>

            {index < claimableUbiAmounts.length - 1 && " · "}
          </span>
        ))}
        {showInsufficientGasWarningUbi && (
          <IoWarning
            style={{ cursor: "pointer" }}
            onClick={() => {
              setDrawerOpen(true)
            }}
            color="orange"
          />
        )}
      </div>

      <div className="text-base font-bold">
        <span className="text-gradient-color">
          {claimableOneTimeAmounts.length > 0 && `+ Reward `}
        </span>
        {claimableOneTimeAmounts.map((item, index) => (
          <span key={index}>
            <span
              className={`${item.sufficientGas ? "text-gradient-color" : "text-gray-5 line-through"} `}
            >
              {formatValue(item.amount, formatOptions)}
              {`G$ ${getChainName(item.chainId)}!`}
            </span>
            <span className="text-gradient-color">
              {index < claimableOneTimeAmounts.length - 1 && " · "}
            </span>
          </span>
        ))}
        {showInsufficientGasWarningOneTimeReward && (
          <IoWarning
            style={{ cursor: "pointer" }}
            onClick={() => {
              setDrawerOpen(true)
            }}
            color="orange"
          />
        )}
      </div>
      <Drawer isOpen={isDrawerOpen} onClose={() => setDrawerOpen(false)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "16px",
            paddingBlock: "16px",
          }}
        >
          <h2
            style={{
              color: "white",
              fontSize: "24px",
              fontWeight: 600,
              marginTop: "16px",
              textAlign: "left",
            }}
          >
            {goodDollarTranslations.insufficientGas.title}
          </h2>
          <p
            style={{
              color: "#999",
              fontSize: "14px",
              fontWeight: 400,
              textAlign: "left",
            }}
          >
            {goodDollarTranslations.insufficientGas.bodyText}
          </p>
        </div>
      </Drawer>
    </>
  )
}
