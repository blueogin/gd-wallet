import { useState } from "react"
import { BsExclamationTriangleFill } from "react-icons/bs"

import { useTranslation } from "translations"
import { getChainName } from "@/chain/chains"
import { formatValue } from "@/components/Utils/format"
import Drawer from "@/ui/drawer/Drawer"

import { type EligibleClaimWithGas, formatOptions } from "../GoodDollarView"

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

  const claimableUbiAmounts = claimableAmounts.filter((c) => c.type === "ubi")
  const claimableOtherAmounts = claimableAmounts.filter((c) => c.type !== "ubi")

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
            {!item.sufficientGas && (
              <BsExclamationTriangleFill
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setDrawerOpen(true)
                }}
                color="orange"
              />
            )}
            {index < claimableUbiAmounts.length - 1 && " · "}
          </span>
        ))}
      </div>

      <div className="text-base font-bold">
        {claimableOtherAmounts.map((item, index) => (
          <span
            key={index}
            style={{
              display: "flex",
              alignItems: "center",
              alignContent: "center",
              justifyContent: "space-between",
              gap: "4px",
            }}
          >
            {index === 0 && (
              <span className="text-gradient-color">+ Reward </span>
            )}
            <span
              className={`${item.sufficientGas ? "text-gradient-color" : "text-gray-5 line-through"} `}
            >
              {formatValue(item.amount, formatOptions)}
              {`G$ ${getChainName(item.chainId)}!`}
            </span>
            {!item.sufficientGas && (
              <BsExclamationTriangleFill
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setDrawerOpen(true)
                }}
                color="orange"
              />
            )}
            {index < claimableOtherAmounts.length - 1 && " · "}
          </span>
        ))}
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
