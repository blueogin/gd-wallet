"use client"

import { useEffect, useState } from "react"

import { useTranslation } from "translations"

import { useOneTimeReward } from "../GoodDollar/hooks/useOneTimeReward"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import WelcomeRewards from "@/components/WelcomeRewards/WelcomeRewards"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"
import { setIsEligibleForWelcomeReward } from "@/utils/welcomeRewardEligibility"

export default function PromoAuthView() {
  const { locale, translations } = useTranslation()
  const gotoRoot = useRouteTransition(`/${locale}`)

  const { signer } = useSessionContext()
  const [showWelcomeReward, setShowWelcomeReward] = useState(false)

  const oneTimeReward = useOneTimeReward({
    claimConfig: config.g$claim,
    chainId: CELO_CHAIN_ID,
    signer: signer?.EVM,
  })
  setBottomSheetProps({ title: translations.options.welcomeReward })
  useEffect(() => {
    if (oneTimeReward) {
      if (
        oneTimeReward.isError ||
        !oneTimeReward.isActive ||
        oneTimeReward.hasClaimedReward
      ) {
        gotoRoot()
      } else {
        setIsEligibleForWelcomeReward(true)
        setShowWelcomeReward(true)
      }
    }
  }, [oneTimeReward, gotoRoot])

  if (!oneTimeReward || oneTimeReward.isError || !showWelcomeReward) {
    return <LoadingSpinner />
  }

  return <WelcomeRewards rewardAmount={oneTimeReward.rewardAmount} />
}
