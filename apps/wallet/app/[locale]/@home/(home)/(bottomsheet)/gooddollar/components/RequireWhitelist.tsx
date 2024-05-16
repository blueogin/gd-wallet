import Link from "next/link"

import { useTranslation } from "translations"

import { PrimaryButton } from "@/components/Form/Button/Button"

type RequireWhitelistProps = {
  onWhitelist: () => void
}

export const RequireWhitelist = ({ onWhitelist }: RequireWhitelistProps) => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar

  return (
    <div className="flex flex-col py-48 w-full px-8 text-center gap-6">
      <h1>{goodDollarTranslations.whitelistRequired}</h1>
      <span>{goodDollarTranslations.faceVerificationRequired} </span>
      <PrimaryButton onClick={onWhitelist}>
        {goodDollarTranslations.verify}
      </PrimaryButton>
      <span>
        {goodDollarTranslations.privacyDisclaimer}
        <Link href="https://www.facetec.com/#page-blk-security" target="_blank">
          <u> {goodDollarTranslations.learnMore}</u>
        </Link>
      </span>
    </div>
  )
}
