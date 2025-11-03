"use client"

import { useState } from "react"
import Image from "next/image"
import { BsInfoCircleFill } from "react-icons/bs"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"
import { CELO_CHAIN_ID, XDC_CHAIN_ID } from "@/chain/chain-ids"
import { Celo, Gift } from "@/components/Icons"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { identityStore } from "@/gooddollar/stores/identityStore"
import { inviteStore } from "@/gooddollar/stores/inviteStore"
import { usePrimaryChainId } from "@/hooks/usePrimaryChainId"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

import ChainInviteBox from "./components/ChainInviteBox"
import InvCodeBox from "./components/InvCodeBox"
import InviteesListBox from "./components/InviteesListBox"
import TotalEarnedBox from "./components/TotalEarnedBox"
import styles from "./InviteView.module.css"

// https://docs.gooddollar.org/about-the-protocol/protocol-v3-documentation/core-contracts-and-api/invites#inviteejoined

export default function InviteView() {
  // TODO: currently the invite view will be fixed, requires thinking how to reflect multi chains invites
  const primaryChainId = usePrimaryChainId()
  const invites = useSnapshot(inviteStore)
  const invite = invites[primaryChainId]
  const identity = useSnapshot(identityStore)[primaryChainId]
  const { translations } = useTranslation()
  const [isInfoSliderOpen, setIsInfoSliderOpen] = useState(false)
  const inviteTranslations = translations.invite

  setBottomSheetProps({ title: translations.gooddollar.title })

  if (
    invite.isLoading ||
    invites[CELO_CHAIN_ID].isLoading ||
    invites[XDC_CHAIN_ID].isLoading ||
    identity.isLoading
  )
    return <LoadingSpinner />
  if (
    invite.isError ||
    invites[CELO_CHAIN_ID].isError ||
    invites[XDC_CHAIN_ID].isError ||
    identity.isError
  )
    return <div>{"ERROR"}</div>

  const { user, pendingInvitees, getAddressForInviteCode } = invite
  const celoData = invites[CELO_CHAIN_ID]
  const xdcData = invites[XDC_CHAIN_ID]
  const userInfo = {
    ...user,
    totalEarned:
      (celoData.isLoading || celoData.isError
        ? BigInt(0)
        : celoData.user.totalEarned) +
      (xdcData.isLoading || xdcData.isError
        ? BigInt(0)
        : xdcData.user.totalEarned),
  }

  const celoBounty =
    celoData.isLoading || celoData.isError
      ? BigInt(0)
      : celoData.bountyLevel.bounty
  const xdcBounty =
    xdcData.isLoading || xdcData.isError
      ? BigInt(0)
      : xdcData.bountyLevel.bounty

  const { shareLink, ensureSignup, rewardReceival } = inviteTranslations
  const inviteStepsTranslations = [shareLink, ensureSignup, rewardReceival]

  console.log(
    "Mike identity.whitelistedOnChainOrDefault",
    identity.whitelistedOnChainOrDefault,
  )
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
          {inviteTranslations.reward}
        </Typography>

        <Typography style="16-400" align="center">
          {inviteTranslations.inviteeReward}
        </Typography>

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

      <GradBox
        padding="--spacing-16"
        fullWidth
        align="start"
        borderColor="--color-dark-grey"
      >
        <div className={styles.chainInviteBoxesContainer}>
          <Typography style="16-400">
            {inviteTranslations.personalInviteLink}
          </Typography>
          <div className={styles.chainInviteBoxesRow}>
            <div className={styles.chainInviteBoxWrapper}>
              <ChainInviteBox
                user={celoData.user}
                isWhitelisted={identity.whitelistedOnChainOrDefault > 0}
                getJoinCallData={invite.getJoinCallData}
                chainId={CELO_CHAIN_ID}
                bountyAmount={celoBounty}
              />
            </div>
            <div className={styles.chainInviteBoxWrapper}>
              <ChainInviteBox
                user={xdcData.user}
                isWhitelisted={identity.whitelistedOnChainOrDefault > 0}
                getJoinCallData={invite.getJoinCallData}
                chainId={XDC_CHAIN_ID}
                bountyAmount={xdcBounty}
              />
            </div>
          </div>
          <Typography style="14-400" color="--color-dark-grey" align="center">
            {inviteTranslations.oneChainOnly}
          </Typography>
        </div>
      </GradBox>
      <InvCodeBox
        user={user}
        whitelistedOnChain={identity.whitelistedOnChainOrDefault}
        getAddressForInviteCode={getAddressForInviteCode}
      />
      <TotalEarnedBox user={userInfo} />
      {celoData.user.totalEarned > 0 && (
        <InviteesListBox
          invitees={
            celoData.isLoading || celoData.isError ? [] : celoData.invitees
          }
          pendingInvitees={pendingInvitees}
          chainId={CELO_CHAIN_ID}
        />
      )}
      {xdcData.user.totalEarned > 0 && (
        <InviteesListBox
          invitees={
            xdcData.isLoading || xdcData.isError ? [] : xdcData.invitees
          }
          pendingInvitees={pendingInvitees}
          chainId={XDC_CHAIN_ID}
        />
      )}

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
