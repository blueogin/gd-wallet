"use client"

import { formatUnits } from "ethers"
import React from "react"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { formatValue } from "@/components/Utils/format"
import { getUser } from "@/gooddollar/methods/invite"
import Typography from "@/ui/typography/Typography"

export default function TotalEarnedBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { totalEarned, bountyAtJoin, bountyPaid } = props.user

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const cumulativeEarned =
    totalEarned + (bountyPaid ? bountyAtJoin / BigInt(2) : BigInt(0))

  const getTotalEarned = () =>
    formatValue(formatUnits(cumulativeEarned, 18), {
      symbol: "G$",
      precision: 6,
      useLargeNumberFormat: true,
      minimumFraction: 2,
      stripIfInteger: true,
    })

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">{inviteTranslations.totalRewards}</Typography>
      <div style={{ display: "flex", gap: 4, alignItems: "baseline" }}>
        <Typography style="24-600">{getTotalEarned()}</Typography>
      </div>
    </div>
  )
}
