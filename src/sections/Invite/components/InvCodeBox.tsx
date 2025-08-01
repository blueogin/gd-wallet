"use client"

import { useDebouncedEffect } from "@react-hookz/web"
import Link from "next/link"
import React, { useEffect, useState } from "react"
import {
  BsArrowRepeat,
  BsCheckCircleFill,
  BsExclamationCircleFill,
} from "react-icons/bs"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "../InviteView.module.css"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { ZERO_ADDRESS, isSameAddress } from "@/ethers-utils"
import { inviteCodeStore } from "@/gooddollar/stores/inviteCodeStore"
import type { User } from "@/gooddollar/stores/inviteStore"
import { useSessionContext } from "@/login"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export default function InvCodeBox(props: {
  user: User
  getAddressForInviteCode: (inviteCode: string) => Promise<string>
  whitelistedOnChain: number
}) {
  const { user, whitelistedOnChain, getAddressForInviteCode } = props

  const { addresses } = useSessionContext()
  const evmAddress = addresses?.get("EVM")

  const { translations, locale } = useTranslation()
  const inviteTranslations = translations.invite
  const homeTranslations = translations.home

  const { inviteCode } = useSnapshot(inviteCodeStore)

  const [inviteCodeInputValue, setInviteCodeInputValue] = useState(inviteCode)
  const [isValidInviteCode, setIsValidInviteCode] = useState(false)
  const [isValidating, setIsValidating] = useState(false)

  // Set validating state whenever input changes
  useEffect(() => {
    if (inviteCodeInputValue) {
      setIsValidating(true)
    }
  }, [inviteCodeInputValue])

  useDebouncedEffect(
    async () => {
      inviteCodeStore.inviteCode = inviteCodeInputValue

      if (!inviteCodeInputValue) {
        setIsValidInviteCode(false)
        setIsValidating(false)
        return
      }

      if (!evmAddress) {
        return
      }

      const address = await getAddressForInviteCode(inviteCodeInputValue)
      if (
        isSameAddress(address, evmAddress) ||
        isSameAddress(address, ZERO_ADDRESS)
      ) {
        setIsValidInviteCode(false)
        setIsValidating(false)
        return
      }
      setIsValidInviteCode(true)
      setIsValidating(false)
    },
    [evmAddress, inviteCodeInputValue, getAddressForInviteCode],
    500,
    3000,
  )

  // Hide component if:
  // 1. User has gotten his bounty already
  // 2. User has already joined an inviter (invitedBy is not zero address)
  // 3. User did not first register on the Celo chain
  if (
    user.bountyPaid ||
    !isSameAddress(user.invitedBy, ZERO_ADDRESS) ||
    whitelistedOnChain !== CELO_CHAIN_ID
  ) {
    return null
  }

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
          value={inviteCodeInputValue ?? undefined}
          onChange={(e) => setInviteCodeInputValue(e.target.value)}
        />

        {inviteCodeInputValue && (
          <div className={styles.validationIconContainer}>
            {isValidating ? (
              <BsArrowRepeat
                fill="blue"
                className={styles.spinningIcon}
                size={18}
              />
            ) : isValidInviteCode ? (
              <BsCheckCircleFill size={18} fill="cyan" />
            ) : (
              <BsExclamationCircleFill size={18} fill="red" />
            )}
          </div>
        )}
      </div>

      <Link
        className={styles.btn}
        href={isValidInviteCode ? `/${locale}/gooddollar` : ""}
        scroll={false}
        aria-disabled={!isValidInviteCode}
      >
        <Typography
          style="14-400"
          color={!isValidInviteCode ? "--color-dark-grey" : "--color-blue"}
        >
          {homeTranslations.claim}
        </Typography>
      </Link>
    </GradBox>
  )
}
