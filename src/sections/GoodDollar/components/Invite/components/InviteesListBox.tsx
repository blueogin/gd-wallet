
"use client"

import {
  BsCheckCircleFill,
  BsClockHistory,
  BsInfoCircleFill,
} from "react-icons/bs"

import { useTranslation } from "translations"
import { getChainName } from "@/chain/chains"
import { truncateString } from "@/components/Utils/format"
import Typography from "@/ui/typography/Typography"

import styles from "../InviteView.module.css"

export default function InviteesListBox(props: {
  invitees: ReadonlyArray<string>
  pendingInvitees: ReadonlyArray<string>
  chainId: number
}) {
  const { invitees, pendingInvitees, chainId } = props

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">
        {inviteTranslations.whoJoinedWithChainId(getChainName(chainId))}
      </Typography>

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
