"use client"

import { useDebouncedEffect } from "@react-hookz/web"
import Link from "next/link"
import React, { useEffect, useState } from "react"
import {
  FaCircleCheck,
  FaCircleExclamation,
  FaCircleNotch,
} from "react-icons/fa6"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { ZERO_ADDRESS, isSameAddress } from "@/ethers-utils"
import { getUser } from "@/gooddollar/methods/invite"
import { useSessionContext } from "@/login"
import {
  inviteCodeState,
  setInviteCode,
} from "@/sections/GoodDollar/stores/inviteCodeStore"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export default function InvCodeBox(props: {
  user: Readonly<Awaited<ReturnType<typeof getUser>>>
  whiteListedOnChain: number
}) {
  const { invitedBy, bountyPaid, joinedAt, inviteCode } = props.user
  const { addresses } = useSessionContext()
  const evmAddress = addresses?.get("EVM")

  const { translations, locale } = useTranslation()
  const inviteTranslations = translations.invite
  const homeTranslations = translations.home

  const inviteCodeStore = useSnapshot(inviteCodeState).state

  const isDirectJoinUser = invitedBy === ZERO_ADDRESS
  const isClaimButtonDisabled = !inviteCodeStore.isValid

  const [inviteCodeInputValue, setInviteCodeInputValue] = useState(
    inviteCodeStore.isValid ? inviteCodeStore.inviteCode : "",
  )
  const [isValidating, setIsValidating] = useState(false)

  // Set validating state whenever input changes
  useEffect(() => {
    if (inviteCodeInputValue) {
      setIsValidating(true)
    }
  }, [inviteCodeInputValue])

  useDebouncedEffect(
    () => {
      if (inviteCodeInputValue) {
        setInviteCode(inviteCodeInputValue)
      }
      setIsValidating(false)
    },
    [inviteCodeInputValue],
    500,
    3000,
  )

  // Hide component if:
  // 1. User doesn't have an invite code
  // 2. User has already joined (invitedBy !== ZERO_ADDRESS)
  // 3. User is whitelisted on the wrong chain (whitelistedOnWrongChainState)
  if (
    !evmAddress ||
    !inviteCode ||
    !isDirectJoinUser ||
    bountyPaid ||
    joinedAt === BigInt(0) ||
    props.whiteListedOnChain !== CELO_CHAIN_ID
  ) {
    return null
  }

  // Check for valid invite code that's not a self-invite
  const isValidInviteCode =
    inviteCodeStore.isValid &&
    !isSameAddress(inviteCodeStore.inviterAddress, evmAddress)

  return (
    <GradBox
      padding="--spacing-16"
      fullWidth
      align="start"
      borderColor="--color-dark-grey"
    >
      <Typography style="16-400">{inviteTranslations.inviteCode}</Typography>

      <div className={styles.inputContainer}>
        <input
          className={`${styles.input} ${styles.inputField} ${
            inviteCodeInputValue
              ? styles.inputFieldWithValidation
              : styles.inputFieldStandard
          }`}
          type="input"
          placeholder={inviteTranslations.inviteCodePlaceholder}
          value={inviteCodeInputValue}
          onChange={(e) => setInviteCodeInputValue(e.target.value)}
        />

        {inviteCodeInputValue && (
          <div className={styles.validationIconContainer}>
            {isValidating ? (
              <FaCircleNotch
                fill="blue"
                className={styles.spinningIcon}
                size={18}
              />
            ) : isValidInviteCode ? (
              <FaCircleCheck size={18} fill="cyan" />
            ) : (
              <FaCircleExclamation size={18} fill="red" />
            )}
          </div>
        )}
      </div>

      <Link
        className={styles.btn}
        href={isClaimButtonDisabled ? "" : `/${locale}/gooddollar`}
        scroll={false}
        aria-disabled={isClaimButtonDisabled}
      >
        <Typography
          style="14-400"
          color={isClaimButtonDisabled ? "--color-dark-grey" : "--color-blue"}
        >
          {homeTranslations.claim}
        </Typography>
      </Link>
    </GradBox>
  )
}
