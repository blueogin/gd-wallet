"use client"

import React from "react"
import {
  BsCheckCircleFill,
  BsClockHistory,
  BsInfoCircleFill,
} from "react-icons/bs"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { truncateString } from "@/components/Utils/format"
import Typography from "@/ui/typography/Typography"

export default function InviteesListBox(props: {
  invitees: ReadonlyArray<string>
  pendingInvitees: ReadonlyArray<string>
}) {
  const { invitees, pendingInvitees } = props

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">{inviteTranslations.whoJoined}</Typography>

      {invitees.map((address) => (
        <div
          key={address}
          style={{
            display: "flex",
            gap: 8,
            justifyContent: "space-between",
          }}
        >
          <Typography style="16-600" color="--color-light-grey">
            {truncateString(address, 6, 6)}
          </Typography>
          {pendingInvitees?.includes(address) ? (
            <BsClockHistory size={25} />
          ) : (
            <BsCheckCircleFill size={25} />
          )}
        </div>
      ))}

      <div style={{ display: "flex", gap: 8 }}>
        <BsInfoCircleFill size={36} style={{ minWidth: 24 }} />
        <Typography style="14-400" color="--color-dark-grey">
          {inviteTranslations.friendReminder}
        </Typography>
      </div>
    </div>
  )
}
