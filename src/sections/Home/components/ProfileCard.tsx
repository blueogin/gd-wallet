"use client"

import Image from "next/image"
import Jazzicon, { jsNumberForAddress } from "react-jazzicon"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { formatUSDValue } from "@/components/Utils/format"
import CopyButton from "@/components/copy-button/CopyButton"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"
import { createNotification } from "@/ui/notifications/notificationStore"

type ProfileCardProps = {
  userName?: string
  profileImage?: string
  aggregatedUsdValue?: string
  isLoadingValue?: boolean
  onClickOptions?: () => void
}

export const ProfileCard = ({
  userName,
  profileImage,
  aggregatedUsdValue,
  isLoadingValue,
}: ProfileCardProps) => {
  const { translations } = useTranslation()
  const { signer } = useSessionContext()
  const { captureEvent } = useAnalytics()

  const optionsTranslations = translations.options
  const usdFormatted =
    aggregatedUsdValue !== undefined
      ? formatUSDValue(aggregatedUsdValue)
      : undefined

  const handleCopyPublicKey = async () => {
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
              {profileImage ? (
                <Image
                  alt={userName ?? ""}
                  src={profileImage}
                  unoptimized={
                    profileImage.includes("lh3.googleusercontent.com")
                      ? false
                      : true
                  }
                  placeholder="empty"
                  height={34}
                  width={34}
                  style={{
                    borderRadius: "50%",
                    height: "34px",
                    width: "34px",
                    objectFit: "cover",
                  }}
                  onError={(e) => {
                    e.currentTarget.src = "/icons/96.png"
                  }}
                />
              ) : (
                <Jazzicon
                  diameter={34}
                  seed={jsNumberForAddress(signer?.EVM.address ?? "")}
                />
              )}
              <div className="items-start sentry-mask">
                <h5>{userName}</h5>
              </div>
            </div>
          </div>

          <div className={"flex gap-3 justify-between items-end"}>
            <div className="text-4xl text-gradient-color">
              <span className="font-semibold">{usdFormatted ?? "N/A"}</span>{" "}
            </div>
          </div>

          <div className=" absolute top-5 right-5 justify-center">
            <CopyButton
              text={signer?.EVM.address}
              onClick={handleCopyPublicKey}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
