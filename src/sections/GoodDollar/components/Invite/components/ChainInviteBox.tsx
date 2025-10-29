"use client"

import Image from "next/image"
import { formatUnits } from "ethers"

import { useTranslation } from "translations"
import { getChainName } from "@/chain/chains"
import { getChainIcon } from "@/components/Typo/ChainIcon"
import CopyButton from "@/components/copy-button/CopyButton"
import ShareButton from "@/components/share-button/ShareButton"
import { formatValue } from "@/components/Utils/format"
import type { User } from "@/gooddollar/stores/inviteStore"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

import styles from "../InviteView.module.css"

export default function ChainInviteBox(props: {
  user: User
  chainId: number
  bountyAmount: bigint
}) {
  const { user, chainId, bountyAmount } = props
  const hasInviteCode = user.inviteCode.length > 0

  const { translations } = useTranslation()
  const inviteTranslations = translations.invite

  const inviteLink = hasInviteCode
    ? `https://${typeof window !== "undefined" ? window.location.host : ""}?inviteCode=${user.inviteCode}&chainId=${chainId}`
    : ""

  const formattedReward = formatValue(formatUnits(bountyAmount, 18), {
    symbol: "G$",
    precision: 6,
    useLargeNumberFormat: true,
    minimumFraction: 2,
    stripIfInteger: true,
  })

  const chainName = getChainName(chainId)
  const chainIcon = getChainIcon(chainId)

  return (
    <GradBox
      padding="--spacing-8"
      fullWidth
      align="start"
      borderColor="--color-dark-grey"
    >
      <div className={styles.chainInviteBox}>
        <div className={styles.chainInviteBoxHeader}>
          <Image
            src={chainIcon}
            alt={chainName}
            width={24}
            height={24}
            style={{ borderRadius: "50%" }}
          />
          <Typography style="14-400">
            {chainName} {formattedReward}
          </Typography>
        </div>
        <div className={styles.chainInviteBoxActions}>
          {hasInviteCode && (
            <>
              <ShareButton text={inviteLink} />
              <CopyButton text={inviteLink} />
            </>
          )}
        </div>
      </div>
    </GradBox>
  )
}
