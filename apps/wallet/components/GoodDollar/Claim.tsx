import Image from "next/image"
import Link from "next/link"
import { useCallback, useState } from "react"
import React from "react"

import { useTranslation } from "translations"

import { GrayBgButton, PrimaryButton } from "../Form/Button/Button"
import ArrowUpIcon from "../Icons/arrow-up.svg"
import { BottomSlider, SliderRow } from "../Snippet/BottomSlider/BottomSlider"
import { formatValue } from "../Utils/format"
import Countdown from "./Countdown"
import { ClaimableAmount } from "@/app/[locale]/@home/(home)/(bottomsheet)/gooddollar/hooks/useG$ClaimMultichain"

type ClaimProps = {
  isWhiteListed: boolean
  isReadyToClaim: boolean
  claimableAmounts: ClaimableAmount[]
  nextClaim?: Date
  dailyNumberOfClaimers: number
  dailyClaimedAmount: number
  dailyTotalAmount: number
  whitelistUrl?: string
  onClaim: () => void
}

export const Claim = ({
  isWhiteListed,
  isReadyToClaim,
  claimableAmounts,
  nextClaim,
  dailyNumberOfClaimers,
  dailyClaimedAmount,
  dailyTotalAmount,
  whitelistUrl,
  onClaim,
}: ClaimProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const showStats = false
  const handleClaim = useCallback(() => {
    if (isReadyToClaim) {
      onClaim()
    }
  }, [onClaim, isReadyToClaim])

  const [isSliderOpen, setIsSliderOpen] = useState(Boolean)

  const claimableAmountSum = claimableAmounts.reduce(
    (acc, item) => acc + item.amount,
    0,
  )

  const RequireWhitelist = () => {
    return (
      <div className="flex flex-col py-48 w-full h-dvh px-8 text-center gap-6">
        <h1>{goodDollarTranslations.whitelistRequired}</h1>
        <span>{goodDollarTranslations.faceVerificationRequired} </span>
        <PrimaryButton disabled={!whitelistUrl}>
          <Link href={whitelistUrl ?? ""} target="_self">
            {goodDollarTranslations.verify}
          </Link>
        </PrimaryButton>
        <span>
          {goodDollarTranslations.privacyDisclaimer}
          <Link
            href="https://www.facetec.com/#page-blk-security"
            target="_blank"
          >
            <u> {goodDollarTranslations.learnMore}</u>
          </Link>
        </span>
      </div>
    )
  }

  const ReadyToClaim = () => {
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
              {item.chainDescription}
              {index < claimableAmounts.length - 1 && " · "}
            </span>
          ))}
        </div>
      </>
    )
  }

  const Claimed = () => {
    return (
      <>
        <div className="text-2xl text-center font-semibold">
          <div>{goodDollarTranslations.justALittleLonger}</div>
          <div>{goodDollarTranslations.moreG$Coming}</div>
        </div>
      </>
    )
  }

  const ClaimButton = () => {
    const claimGradientColor = isReadyToClaim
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
      <button className="relative cursor-pointer" onClick={handleClaim}>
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
          <h2 className={`text-center text-gradient-color font-bold`}>
            {text}
          </h2>
        </div>
      </button>
    )
  }

  const ClaimFooter = () => {
    return (
      <div
        className="text-center text-gray-5 text-sm"
        onClick={() => setIsSliderOpen(true)}
      >
        <div>{goodDollarTranslations.today}</div>
        <div className="px-16 leading-[17px]">
          <span className="text-gray-7">
            {formatValue(dailyNumberOfClaimers, {
              precision: 2,
              useLargeNumberFormat: true,
            })}
          </span>{" "}
          {goodDollarTranslations.claimersReceived}{" "}
          <span className="text-gray-7">
            {formatValue(dailyClaimedAmount, {
              precision: 2,
              useLargeNumberFormat: true,
            })}{" "}
            G$
          </span>{" "}
          {goodDollarTranslations.outOf}{" "}
          <span className="text-gray-7">
            {formatValue(dailyTotalAmount, {
              precision: 2,
              useLargeNumberFormat: true,
            })}{" "}
            G$
          </span>{" "}
          {goodDollarTranslations.available}
        </div>

        {showStats && (
          <div className="flex justify-center pt-2">
            <GrayBgButton onClick={() => setIsSliderOpen(true)}>
              <div className="flex justify-center items-center gap-1">
                {goodDollarTranslations.G$Stats}{" "}
                <Image src={ArrowUpIcon} alt="down" />
              </div>
            </GrayBgButton>
          </div>
        )}
      </div>
    )
  }

  const ClaimSliderItem = () => {
    return (
      <div className="divide-y divide-gray-2 px-1 text-sm">
        <SliderRow label="Active claimers"> {dailyNumberOfClaimers}</SliderRow>
        <SliderRow label="Today’s G$ distribution">
          {formatValue(dailyTotalAmount, { precision: 2 })}
        </SliderRow>
      </div>
    )
  }

  if (!isWhiteListed) {
    return <RequireWhitelist />
  }

  return (
    <div className="flex flex-col h-full justify-evenly items-center text-center">
      {/* top */}
      <div>{isReadyToClaim ? <ReadyToClaim /> : <Claimed />}</div>
      {/* middle */}
      <div>
        <ClaimButton />
      </div>

      {/* bottom */}
      <div>
        <ClaimFooter />
      </div>

      {showStats && (
        <BottomSlider isOpen={isSliderOpen} setIsOpen={setIsSliderOpen}>
          <ClaimSliderItem />
        </BottomSlider>
      )}
    </div>
  )
}
