"use client"

import React from "react"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { refreshInviteState } from "../inviteStore"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import CopyButton from "@/components/copy-button/CopyButton"
import PillButton from "@/components/pill-button/PillButton"
import ShareButton from "@/components/share-button/ShareButton"
import { getUser } from "@/gooddollar/methods/invite"
import { joinAndCollectStore } from "@/sections/GoodDollar/stores/joinAndCollectStore"
import GradBox from "@/ui/grad-box/GradBox"
import { createNotification } from "@/ui/notifications/notificationStore"
import Typography from "@/ui/typography/Typography"

export default function ShareLinkBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { inviteCode } = props.user
  const hasInviteCode = inviteCode.length > 0

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const joinAndCollect = useSnapshot(joinAndCollectStore).state
  const [isJoining, setIsJoining] = React.useState(false)

  const myInvLink = hasInviteCode
    ? `http://${window.location.host}?inviteCode=${inviteCode}`
    : ""

  const handleJoin = async () => {
    if (isJoining) return

    setIsJoining(true)
    try {
      if (joinAndCollect.step !== "canJoin") return

      await joinAndCollect.join()
      captureEvent({
        type: AnalyticsEventTypes.GoodDollarInviteJoinSucceeded,
      })
      refreshInviteState()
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
          </div>
        </>
      ) : joinAndCollect.step === "canJoin" ? (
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
