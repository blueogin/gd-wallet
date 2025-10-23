"use client"

import React from "react"

import { useTranslation } from "translations"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import CopyButton from "@/components/copy-button/CopyButton"
import PillButton from "@/components/pill-button/PillButton"
import ShareButton from "@/components/share-button/ShareButton"
import { type EncodedMethod, estimateTypeAndFees, sendTx } from "@/ethers-utils"
import { refreshInviteStore, type User } from "@/gooddollar/stores/inviteStore"
import { getTx } from "@/gooddollar/stores/utils"
import { sessionState } from "@/login/context/SessionContext/storage"
import GradBox from "@/ui/grad-box/GradBox"
import { createNotification } from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

import styles from "../InviteView.module.css"
import { CELO_CHAIN_ID, XDC_CHAIN_ID } from "@/chain/chain-ids"

export default function ShareLinkBox(props: {
  user: User
  isWhitelisted: boolean
  chainId: number
  getJoinCallData: (inviteCode: string | null) => Promise<EncodedMethod>
}) {
  const { user, isWhitelisted, getJoinCallData, chainId } = props
  const hasInviteCode = user.inviteCode.length > 0

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const [isJoining, setIsJoining] = React.useState(false)
  
  const otherChainId = chainId === XDC_CHAIN_ID ? CELO_CHAIN_ID : XDC_CHAIN_ID;

  const myInvLink = hasInviteCode
    ? `https://${window.location.host}?inviteCode=${user.inviteCode}&chainId=${chainId}`
    : ""
  const otherInvLink = hasInviteCode
    ? `https://${window.location.host}?inviteCode=${user.inviteCode}&chainId=${otherChainId}`
    : ""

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

  return (
    <GradBox
      padding="--spacing-16"
      fullWidth
      align="start"
      borderColor="--color-dark-grey"
    >
      <Typography style="16-400">{inviteTranslations.invite}</Typography>

      {hasInviteCode ? (
        <>
          <div className={styles.linkContainer}>
            <Typography style="14-400" color="--color-dark-grey">
              {myInvLink}
            </Typography>
          </div>

          <div className={styles.buttonContainer}>
            <ShareButton text={myInvLink} />
            <CopyButton text={myInvLink} />
            <CopyButton text={otherInvLink} />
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
      )}
    </GradBox>
  )
}
