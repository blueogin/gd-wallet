"use client"

import React from "react"
import { IoCopyOutline } from "react-icons/io5"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"
import { getUser } from "@/gooddollar/methods/invite"
import { convertHexToUtf8 } from "@/sections/WalletConnect/utils/HelperUtils"
import Typography from "@/ui/typography/Typography"

export default function ShareLinkBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { inviteCode } = props.user

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const invCodeUtf8 = convertHexToUtf8(inviteCode || "0x")
  const myInvLink = `http://${window.location.host}?inviteCode=${invCodeUtf8}`
  const [copied, handleCopy] = useClipboardCopy(myInvLink)

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">{inviteTranslations.invite}</Typography>

      <Typography style="14-400" color="--color-dark-grey">
        {myInvLink}
      </Typography>

      <div style={{ display: "flex", gap: 8, height: 35 }}>
        <button
          className={styles.btn}
          onClick={() => {
            navigator.share({ url: myInvLink })
          }}
        >
          <Typography style="14-400" color="--color-blue">
            Share
          </Typography>
        </button>

        <IoCopyOutline
          onClick={handleCopy}
          size={138}
          aria-disabled={copied}
          style={
            copied
              ? {
                  color: "grey",
                  cursor: "not-allowed",
                  backgroundColor: "lightgrey",
                }
              : undefined
          }
          color={"rgb(26, 133, 255)"}
          className={styles.btn}
        />
      </div>
    </div>
  )
}
