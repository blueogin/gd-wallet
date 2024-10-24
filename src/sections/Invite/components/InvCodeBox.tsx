"use client"

import Link from "next/link"
import React, { useState } from "react"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import useLocalStoredInviteCode from "../useLocalStoredInvCode"
import { ZERO_ADDRESS } from "@/ethers-utils"
import { getUser } from "@/gooddollar/methods/invite"
import Typography from "@/ui/typography/Typography"

export default function InvCodeBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
}) {
  const { invitedBy, bountyPaid } = props.user

  const { translations, locale } = useTranslation()
  const inviteTranslations = translations.invite
  const homeTranslations = translations.home

  const { localStoredInvCode } = useLocalStoredInviteCode()

  const [inviteCodeInputValue, setInviteCodeInputValue] =
    useState(localStoredInvCode)

  const directJoin = invitedBy === ZERO_ADDRESS
  const isDisabled = !inviteCodeInputValue || !directJoin || bountyPaid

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
