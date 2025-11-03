"use client"

import React from "react"

import Image from "next/image"
import { formatUnits } from "ethers"

import { useTranslation } from "translations"
import { getChainName } from "@/chain/chains"
import CopyButton from "@/components/copy-button/CopyButton"
import ShareButton from "@/components/share-button/ShareButton"
import PillButton from "@/components/pill-button/PillButton"
import { getChainIcon } from "@/components/Typo/ChainIcon"
import { formatValue } from "@/components/Utils/format"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"
import { sessionState } from "@/login/context/SessionContext/storage"
import { getTx } from "@/gooddollar/stores/utils"
import { type EncodedMethod, estimateTypeAndFees, sendTx } from "@/ethers-utils"
import { captureEvent } from "@/analytics/useAnalytics"
import { AnalyticsEventTypes } from "@/analytics/types"
import { refreshInviteStore, type User } from "@/gooddollar/stores/inviteStore"
import { createNotification } from "@/ui/notifications/notificationStore"

import styles from "../InviteView.module.css"

export default function ChainInviteBox(props: {
  user: User,
  isWhitelisted: boolean
  chainId: number
  bountyAmount: bigint,
  getJoinCallData: (inviteCode: string | null) => Promise<EncodedMethod>
}) {
  const { user, chainId, bountyAmount, isWhitelisted, getJoinCallData } = props
  const [isJoining, setIsJoining] = React.useState(false)
  const hasInviteCode = user.inviteCode.length > 0

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const inviteLink = hasInviteCode
    ? `https://${typeof window !== "undefined" ? window.location.host : ""}?inviteCode=${user.inviteCode}&chainId=${chainId}`
    : ""

  const formattedReward = formatValue(formatUnits(bountyAmount, 18), {
    symbol: "G$",
    precision: 6,
    useLargeNumberFormat: true,
    minimumFraction: 2,
    stripIfInteger: true,
  })

  const chainName = getChainName(chainId)
  const chainIcon = getChainIcon(chainId)

  const handleJoin = async () => {
    if (isJoining) return

    setIsJoining(true)
    try {
      const signer = sessionState.session?.signer.EVM
      if (!signer) {
        throw new Error("No signer found")
      }

      const callData = await getJoinCallData(null)
      const { gasLimit, ...broadCastRequest } = await getTx(
        chainId,
        signer.address,
        callData,
      )
      const broadcastOptions = await estimateTypeAndFees(chainId)
      await sendTx(signer, gasLimit, broadCastRequest, broadcastOptions)

      captureEvent({
        type: AnalyticsEventTypes.GoodDollarInviteJoinSucceeded,
        chainId: chainId,
        rewardAmount: Number(bountyAmount),
      })
      refreshInviteStore()
      createNotification({
        status: "success",
        autoClose: true,
        message: "Joined Successfully",
      })
    } catch (error) {
      console.error(error)
      createNotification({
        status: "error",
        autoClose: true,
        message: "Failed to join",
      })
      captureEvent({
        type: AnalyticsEventTypes.GoodDollarInviteJoinFailed,
        reason: error instanceof Error ? error.message : "Unknown error",
      })
    } finally {
      setIsJoining(false)
    }
  }
  console.log("Mike isWhitelisted hasInviteCode", isWhitelisted, hasInviteCode);
  return (
    <GradBox
      padding="--spacing-16"
      fullWidth
      align="start"
      borderColor="--color-dark-grey"
    >
      <div className={styles.chainInviteBox}>
        {
          hasInviteCode ? (
            <>
              <div className={styles.chainInviteBoxHeader}>
                <Image
                  src={chainIcon}
                  alt={chainName}
                  width={24}
                  height={24}
                  style={{ borderRadius: "50%" }}
                />
                <Typography style="14-400">{formattedReward}</Typography>
              </div>
              <div className={styles.chainInviteBoxActions}>
                {hasInviteCode && (
                  <>
                    <ShareButton text={inviteLink} />
                    <CopyButton text={inviteLink} />
                  </>
                )}
              </div> 
            </>
            ) : isWhitelisted ? (
              <>
                <div className={styles.linkContainer}>
                  <Typography style="14-400" color="--color-dark-grey">
                    {inviteTranslations.joinToGetInviteLink}
                  </Typography>
                </div>
                <div className={styles.buttonContainer}>
                  <PillButton
                    label={isJoining ? "Joining..." : "Join"}
                    disabled={isJoining}
                    onClick={handleJoin}
                  />
                </div>
              </>
            ) : (
              <div className={styles.linkContainer}>
                <Typography style="14-400" color="--color-red">
                  {inviteTranslations.whitelistRequired}
                </Typography>
              </div>
            )
        }
      </div>
    </GradBox>
  )
}
