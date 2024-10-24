"use client"

import React from "react"
import { MdCheckCircle, MdInfo, MdTimelapse } from "react-icons/md"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { truncateString } from "@/components/Utils/format"
import { getInvitees, getPendingInvitees } from "@/gooddollar/methods/invite"
import Typography from "@/ui/typography/Typography"

export default function InviteesListBox(props: {
  invitees: Readonly<Awaited<ReturnType<typeof getInvitees>>>
  pendingInvitees: Readonly<Awaited<ReturnType<typeof getPendingInvitees>>>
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
            <MdTimelapse size={25} />
          ) : (
            <MdCheckCircle size={25} />
          )}
        </div>
      ))}

      <div style={{ display: "flex", gap: 8 }}>
        <MdInfo size={36} style={{ minWidth: 24 }} />
        <Typography style="14-400" color="--color-dark-grey">
          {inviteTranslations.friendReminder}
        </Typography>
      </div>
    </div>
  )
}
