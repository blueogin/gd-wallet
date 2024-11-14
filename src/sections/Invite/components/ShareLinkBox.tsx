"use client"

import React from "react"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import CopyButton from "@/components/copy-button/CopyButton"
import ShareButton from "@/components/share-button/ShareButton"
import { getUser } from "@/gooddollar/methods/invite"
import { convertHexToUtf8 } from "@/sections/WalletConnect/utils/HelperUtils"
import Typography from "@/ui/typography/Typography"

export default function ShareLinkBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { inviteCode } = props.user

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const invCodeUtf8 = convertHexToUtf8(inviteCode || "0x").replace(/\0+$/, "")
  const myInvLink = `http://${window.location.host}?inviteCode=${invCodeUtf8}`

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">{inviteTranslations.invite}</Typography>

      <Typography style="14-400" color="--color-dark-grey">
        {myInvLink}
      </Typography>

      <div style={{ display: "flex", gap: 8, height: 35 }}>
        <ShareButton text={myInvLink} />
        <CopyButton text={myInvLink} />
      </div>
    </div>
  )
}
