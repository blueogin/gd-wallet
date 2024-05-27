import { getChainName } from "ethers-utils"
import { getG$ContractAddress } from "gooddollar/contracts/pool"
import { useTranslation } from "translations"

import { ChainId, UpdateNotification } from "./types"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { useNotificationHubContext } from "@/components/NotificationHub/NotificationHubContext"
import { formatValue } from "@/components/Utils/format"
import { config } from "@/config"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export const useClaimNotifications = () => {
  const { translations } = useTranslation()
  const goodDollarTranslations = translations.gooddollar
  const { signer } = useSessionContext()
  const { mutateBalances } = useTokenBalances(config, signer?.EVM.address)
  const { createNotification } = useNotificationHubContext()
  const { captureEvent } = useAnalytics()

  const notifyOfClaimInitiation = (
    chain: ChainId,
    amount: number,
  ): UpdateNotification => {
    const { updateNotification } = createNotification({
      msg: `${goodDollarTranslations.claimInitiated(formatValue(amount, { precision: 2 }), getChainName(chain))}`,
      state: "pending",
    })
    return updateNotification
  }

  const notifyOfClaimSuccess = (
    chainId: ChainId,
    amount: number,
    updateNotification: UpdateNotification,
  ) => {
    captureEvent({
      type: AnalyticsEventTypes.GoodDollarClaimSucceeded,
      chainId,
      amount,
    })
    updateNotification({
      msg: `${goodDollarTranslations.claimSucceeded(formatValue(amount, { precision: 2 }), getChainName(chainId))}`,
      state: "resolved",
    })
    postMessageToReactNative({
      type: "GOODDOLLAR_CLAIMED",
      chainId,
      amount,
    })

    // Mutate gooddollar balances
    const tokenAddress = getG$ContractAddress(chainId, "GoodDollar")
    if (tokenAddress) {
      mutateBalances()
    }
  }

  const notifyOfClaimFailure = (
    chainId: ChainId,
    updateNotification: UpdateNotification,
  ) => {
    // On claim failed
    captureEvent({
      type: AnalyticsEventTypes.GoodDollarClaimFailed,
      chainId,
    })
    updateNotification({
      msg: `${goodDollarTranslations.claimFailed(getChainName(chainId))}`,
      state: "rejected",
    })
  }

  return { notifyOfClaimInitiation, notifyOfClaimSuccess, notifyOfClaimFailure }
}
