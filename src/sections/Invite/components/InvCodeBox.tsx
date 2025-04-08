"use client"

import { useDebouncedEffect } from "@react-hookz/web"
import Link from "next/link"
import React, { useState } from "react"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { ZERO_ADDRESS } from "@/ethers-utils"
import { getUser } from "@/gooddollar/methods/invite"
import {
  inviteCodeState,
  setInviteCode,
} from "@/sections/GoodDollar/stores/inviteCodeStore"
import Typography from "@/ui/typography/Typography"

export default function InvCodeBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { invitedBy, bountyPaid, joinedAt } = props.user

  const { translations, locale } = useTranslation()
  const inviteTranslations = translations.invite
  const homeTranslations = translations.home

  const inviteCodeSnap = useSnapshot(inviteCodeState).state

  const directJoin = invitedBy === ZERO_ADDRESS
  const isDisabled =
    !inviteCodeSnap.isValid ||
    !directJoin ||
    bountyPaid ||
    joinedAt === BigInt(0)

  const [inviteCodeInputValue, setInviteCodeInputValue] = useState(
    inviteCodeSnap.isValid ? inviteCodeSnap.inviteCode : "",
  )
  useDebouncedEffect(
    () => {
      setInviteCode(inviteCodeInputValue)
    },
    [inviteCodeInputValue],
    500,
    3000,
  )

  return (
    <div className={styles.inviteSection}>
      <Typography style="16-400">{inviteTranslations.inviteCode}</Typography>

      <input
        className={styles.input}
        type="input"
        disabled={bountyPaid}
        placeholder={inviteTranslations.inviteCodePlaceholder}
        value={inviteCodeInputValue}
        onChange={(e) => setInviteCodeInputValue(e.target.value)}
      />

      <Link
        className={styles.btn}
        href={isDisabled ? "" : `/${locale}/gooddollar`}
        scroll={false}
        aria-disabled={isDisabled}
      >
        <Typography
          style="14-400"
          color={isDisabled ? "--color-dark-grey" : "--color-blue"}
        >
          {homeTranslations.claim}
        </Typography>
      </Link>
    </div>
  )
}
