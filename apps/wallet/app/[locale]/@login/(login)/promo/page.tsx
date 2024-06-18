"use client"

import { useEffect, useState } from "react"
import { MdClose } from "react-icons/md"

import { CELO } from "ethers-utils"
import { useTranslation } from "translations"

import { useOneTimeReward } from "@/app/[locale]/@home/(home)/(bottomsheet)/gooddollar/hooks/useOneTimeReward"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import WelcomeRewards from "@/components/WelcomeRewards/WelcomeRewards"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { isDeltaMobile } from "@/utils/getClientEnvironment"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function Page() {
  const { locale } = useTranslation()
  const gotoRoot = useRouteTransition(`/${locale}`)
  const [showWelcomeReward, setShowWelcomeReward] = useState(false)

  const oneTimeReward = useOneTimeReward({
    claimConfig: config.g$claim,
    chainId: CELO,
  })

  useEffect(() => {
    if (oneTimeReward) {
      if (oneTimeReward.isError || !oneTimeReward.isActive) {
        gotoRoot()
      } else {
        setShowWelcomeReward(true)
      }
    }
  }, [oneTimeReward, gotoRoot])

  if (!oneTimeReward || oneTimeReward.isError || !showWelcomeReward) {
    return <LoadingSpinner />
  }

  return (
    <div className="h-screen flex items-center flex-col">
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
