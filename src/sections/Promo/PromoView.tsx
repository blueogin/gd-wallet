"use client"

import { useWindowSize } from "@react-hookz/web"
import { useEffect, useState } from "react"
import { MdClose } from "react-icons/md"

import { useTranslation } from "translations"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import WelcomeRewards from "@/components/WelcomeRewards/WelcomeRewards"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useOneTimeReward } from "@/sections/GoodDollar/hooks/useOneTimeReward"
import { isDeltaMobile } from "@/utils/getClientEnvironment"
import { postMessageToReactNative } from "@/utils/messageReactNative"
import { setIsEligibleForWelcomeReward } from "@/utils/welcomeRewardEligibility"

export default function PromoView() {
  const { locale } = useTranslation()
  const gotoRoot = useRouteTransition(`/${locale}`)
  const [showWelcomeReward, setShowWelcomeReward] = useState(false)
  const { height } = useWindowSize()

  const oneTimeReward = useOneTimeReward({
    claimConfig: config.g$claim,
    chainId: CELO_CHAIN_ID,
  })

  useEffect(() => {
    if (oneTimeReward) {
      if (oneTimeReward.isError || !oneTimeReward.isActive) {
        gotoRoot()
      } else {
        // Before login, so we don't know if the user has already claimed the reward.
        // Checks on the actual Claim page, prevents recurring users from seeing/claiming it again despite this flag.
        setIsEligibleForWelcomeReward(true)
        setShowWelcomeReward(true)
      }
    }
  }, [oneTimeReward, gotoRoot])

  if (!oneTimeReward || oneTimeReward.isError || !showWelcomeReward) {
    return <LoadingSpinner />
  }

  return (
    <div className="flex items-center flex-col" style={{ height }}>
      <div className="cursor-pointer rounded-full fixed right-4 top-4">
        {isDeltaMobile() && (
          <div className="cursor-pointer rounded-full fixed right-4 top-4">
            <MdClose
              size={25}
              onClick={() =>
                postMessageToReactNative({ type: "EXIT_GOODWALLET_APP" })
              }
            />
          </div>
        )}
      </div>
      <WelcomeRewards rewardAmount={oneTimeReward.rewardAmount} />
    </div>
  )
}
