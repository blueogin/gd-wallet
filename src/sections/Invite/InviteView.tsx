"use client"

import { formatUnits } from "ethers"
import Image from "next/image"
import React, { useState } from "react"
import { BsInfoCircleFill } from "react-icons/bs"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import styles from "./InviteView.module.css"
import InvCodeBox from "./components/InvCodeBox"
import InviteesListBox from "./components/InviteesListBox"
import ShareLinkBox from "./components/ShareLinkBox"
import TotalEarnedBox from "./components/TotalEarnedBox"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { Celo, Gift } from "@/components/Icons"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { formatValue } from "@/components/Utils/format"
import { identityStore } from "@/gooddollar/stores/identityStore"
import { inviteStore } from "@/gooddollar/stores/inviteStore"
import Typography from "@/ui/typography/Typography"

// https://docs.gooddollar.org/about-the-protocol/protocol-v3-documentation/core-contracts-and-api/invites#inviteejoined

export default function InviteView() {
  const invite = useSnapshot(inviteStore)[CELO_CHAIN_ID]
  const identity = useSnapshot(identityStore)[CELO_CHAIN_ID]

  const { translations } = useTranslation()

  // if not auth redirect to login page
  const [isInfoSliderOpen, setIsInfoSliderOpen] = useState(false)
  const inviteTranslations = translations.invite

  setBottomSheetProps({ title: inviteTranslations.title })

  if (invite.isLoading || identity.isLoading) return <LoadingSpinner />
  if (invite.isError || identity.isError) return <div>{"ERROR"}</div>

  const {
    bountyLevel,
    user,
    pendingInvitees,
    invitees,
    getAddressForInviteCode,
    getJoinCallData,
  } = invite

  const inviterBounty = bountyLevel.bounty
  const inviteeBounty = inviterBounty / BigInt(2)

  const { shareLink, ensureSignup, rewardReceival } = inviteTranslations
  const inviteStepsTranslations = [shareLink, ensureSignup, rewardReceival]

  return (
    <div className={styles.pageContainer}>
      <div className={styles.headerContainer}>
        <Image
          style={{ borderRadius: "50%" }}
          src={Gift}
          alt={"invite rewards"}
          width={150}
          height={100}
        />

        <Typography style="24-600" align="center">
          {bountyLevel
            ? inviteTranslations.reward(
                formatValue(formatUnits(inviterBounty, 18), {
                  symbol: "G$",
                  precision: 6,
                  useLargeNumberFormat: true,
                  minimumFraction: 2,
                  stripIfInteger: true,
                }),
              )
            : null}
        </Typography>

        {bountyLevel ? (
          <Typography style="16-400" align="center">
            {bountyLevel
              ? inviteTranslations.inviteeReward(
                  formatValue(formatUnits(inviteeBounty, 18), {
                    symbol: "G$",
                    precision: 6,
                    useLargeNumberFormat: true,
                    minimumFraction: 2,
                    stripIfInteger: true,
                  }),
                )
              : null}
          </Typography>
        ) : null}

        <div
          onClick={() => setIsInfoSliderOpen(true)}
          style={{ display: "flex", gap: 4 }}
        >
          <Typography style="14-400" color="--color-blue">
            <BsInfoCircleFill size={16} color="rgb(26, 133, 255)" />
            {inviteTranslations.how}
          </Typography>
        </div>
      </div>

      <ShareLinkBox
        user={user}
        isWhitelisted={identity.isWhitelisted}
        getJoinCallData={getJoinCallData}
      />
      <InvCodeBox
        user={user}
        whitelistedOnChain={identity.whitelistedOnChainOrDefault}
        getAddressForInviteCode={getAddressForInviteCode}
      />
      <TotalEarnedBox user={user} />
      <InviteesListBox invitees={invitees} pendingInvitees={pendingInvitees} />

      <BottomSlider isOpen={isInfoSliderOpen} setIsOpen={setIsInfoSliderOpen}>
        <div className={styles.sliderContent}>
          <Typography style="24-600">{inviteTranslations.how}</Typography>

          {inviteStepsTranslations.map((step, index) => (
            <div key={index} style={{ display: "flex", gap: 8 }}>
              <div className={styles.gradientStepBtn}>
                {(index + 1).toString()}
              </div>
              <Typography style="14-400" color="--color-light-grey">
                {step}
              </Typography>
            </div>
          ))}

          <Typography style="14-400" color="--color-dark-grey">
            {inviteTranslations.sponsoredBy}
            <Image src={Celo} alt="celo" width={50} />
          </Typography>
        </div>
      </BottomSlider>
    </div>
  )
}
