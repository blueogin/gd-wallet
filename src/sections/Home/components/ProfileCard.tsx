"use client"

import Image from "next/image"
import { MdContentCopy } from "react-icons/md"

import styles from "./WalletSection.module.css"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { Questionmark } from "@/components/Icons"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"
import { formatUSDValue } from "@/components/Utils/format"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"
import { createNotification } from "@/ui/notifications/notificationStore"

type ProfileCardProps = {
  userName?: string
  profileImage?: string
  aggregatedUsdValue?: string
  aggregatedEthValue?: string
  onClickOptions?: () => void
}

export const ProfileCard = ({
  userName,
  profileImage,
  aggregatedUsdValue,
}: ProfileCardProps) => {
  const { translations } = useTranslation()
  const { signer } = useSessionContext()
  const { captureEvent } = useAnalytics()
  const [copiedFrom, onClipboardCopyFrom] = useClipboardCopy(
    signer?.EVM.address,
  )

  const optionsTranslations = translations.options
  const usdFormatted =
    aggregatedUsdValue !== undefined
      ? formatUSDValue(aggregatedUsdValue)
      : undefined
  const isLoadingValue = aggregatedUsdValue === undefined

  const handleCopyPublicKey = async () => {
    onClipboardCopyFrom()

    captureEvent({ type: AnalyticsEventTypes.PublicKeyCopied })

    createNotification({
      message: optionsTranslations.copiedPublicKey,
      status: "success",
      autoClose: true,
    })
  }

  return (
    <div
      className={[
        "bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px relative rounded-2xl",
        isLoadingValue ? "animate-pulse " : "",
      ].join(" ")}
    >
      <div
        className={
          "flex bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to blur-xl absolute -z-10 stick-to-parent"
        }
      />
      <div className={"flex flex-col p-5 rounded-2xl bg-black"}>
        <div className={"flex flex-col gap-8"}>
          <div className="flex gap-3 justify-between">
            <div className="flex items-center gap-3">
              <div>
                {profileImage ? (
                  <Image
                    alt={userName ?? ""}
                    src={profileImage ?? Questionmark}
                    unoptimized
                    placeholder="empty"
                    height={34}
                    width={34}
                    style={{
                      borderRadius: "50%",
                      height: "34px",
                      width: "34px",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div className="rounded-full w-[35px] h-[35px]" />
                )}
              </div>
              <div className="items-start">
                <h5>{userName}</h5>
              </div>
            </div>
          </div>

          <div className={"flex gap-3 justify-between items-end"}>
            <div className={isLoadingValue ? "opacity-10" : ""}>
              <div className="text-4xl text-gradient-color">
                <span className="font-semibold">{usdFormatted ?? "N/A"}</span>{" "}
              </div>
            </div>
          </div>

          <button
            title="Copy public key"
            className={styles.copyAddressBtn}
            onClick={handleCopyPublicKey}
            disabled={copiedFrom}
          >
            <MdContentCopy size={20} />
          </button>
        </div>
      </div>
    </div>
  )
}
