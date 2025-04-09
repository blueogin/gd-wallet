"use client"

import React from "react"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import CopyButton from "@/components/copy-button/CopyButton"
import ShareButton from "@/components/share-button/ShareButton"
import { getUser } from "@/gooddollar/methods/invite"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export default function ShareLinkBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { inviteCode } = props.user
  const hasInviteCode = inviteCode.length > 0

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const myInvLink = hasInviteCode
    ? `http://${window.location.host}?inviteCode=${inviteCode}`
    : ""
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
