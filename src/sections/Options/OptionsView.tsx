"use client"

import Image from "next/image"
import { useCallback, useState } from "react"
import { BsThreeDots } from "react-icons/bs"
import { FaCaretDown } from "react-icons/fa6"
import { MdContentCopy, MdOutlineWarningAmber } from "react-icons/md"

import { useTranslation } from "translations"

import styles from "./OptionsView.module.css"
import accountsIcon from "./accounts-icon.svg"
import OptionsMenu from "./components/OptionsMenu"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { truncateString } from "@/components/Utils/format"
import VersionTag from "@/components/VersionTag/VersionTag"
import { config } from "@/config"
import { SupportedChainTypes, useSessionContext } from "@/login"
import { getPrivateKey } from "@/login/adapters/privatekey"
import { getSessionFromLocalStorage } from "@/login/context/SessionContext/storage"
import { openDialog } from "@/ui/dialog/dialogStore"
import { useNotifications } from "@/ui/notifications/useNotifications"
import Typography from "@/ui/typography/Typography"

export default function OptionsView() {
  const { translations } = useTranslation()
  const { createNotification } = useNotifications()
  const optionsTranslations = translations.options
  setBottomSheetProps({ title: optionsTranslations.title })
  const { signer, type } = useSessionContext()
  const { captureEvent } = useAnalytics()
  const [expanded, setExpanded] = useState(false)
  const [selectedChainType, setSelectedChainType] =
    useState<SupportedChainTypes>()

  const handleCopyPrivateKey = async () => {
    if (!selectedChainType) return
    const session = await getSessionFromLocalStorage()
    if (!session || session.type !== "PRIVATE_KEY") return

    const status = await openDialog({
      title: optionsTranslations.confirmation,
      bodyText: optionsTranslations.privateKeyExportDisclaimer,
      acceptBtnText: "OK",
      rejectBtnText: "Cancel",
    })

    if (status === "accepted") {
      const privateKey = getPrivateKey(selectedChainType, session?.masterSeed)
      navigator.clipboard.writeText(privateKey ?? "")
      captureEvent({ type: AnalyticsEventTypes.PrivateKeyCopied })
      setSelectedChainType(undefined)
      createNotification({
        message: optionsTranslations.copiedPrivateKey,
        status: "success",
        autoClose: true,
      })
    }
  }

  const handleCopyPublicKey = useCallback(() => {
    if (!selectedChainType) return
    const key = signer?.[selectedChainType]?.address

    if (!key) return
    navigator.clipboard.writeText(key)
    captureEvent({ type: AnalyticsEventTypes.PublicKeyCopied })
    setSelectedChainType(undefined)
    createNotification({
      message: optionsTranslations.copiedPublicKey,
      status: "success",
      autoClose: true,
    })
  }, [
    captureEvent,
    createNotification,
    optionsTranslations.copiedPublicKey,
    selectedChainType,
    signer,
  ])

  const accountsLines = signer
    ? Object.keys(signer)
        .map((key) => {
          if (key !== "EVM" && config.env === "production") return null
          const account = signer[key as SupportedChainTypes]
          if (!account) return null
          return (
            <div key={account.address} className={styles.dropdownLine}>
              <div className={styles.dropdownAddrContainer}>
                <Typography style="16-600" color="--color-blue">
                  {key} Address
                </Typography>
                <Typography style="12-400" color="--color-light-grey">
                  {truncateString(account.address)}
                </Typography>
              </div>

              <button
                title="Options"
                className={styles.dropdownButton}
                onClick={() => {
                  setSelectedChainType(key as SupportedChainTypes)
                }}
              >
                <BsThreeDots />
              </button>
            </div>
          )
        })
        .filter(Boolean)
    : []

  const headerLine = (
    <div className={styles.dropdownLine}>
      <div style={{ display: "flex", gap: 20 }}>
        <Image src={accountsIcon} alt={"addresses"} />
        <Typography style="16-600">
          Addresses ({accountsLines.length})
        </Typography>
      </div>

      <button
        title="Options"
        className={styles.dropdownButton}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <FaCaretDown style={{ transform: expanded ? "rotate(180deg)" : "" }} />
      </button>
    </div>
  )

  return (
    <div className={styles.viewContainer}>
      <div className={styles.gradientBorder}>
        <div className={styles.addrDropdown}>
          {accountsLines.length > 1 ? headerLine : accountsLines}
          {expanded && accountsLines}
        </div>
      </div>

      <OptionsMenu />

      <BottomSlider
        isOpen={!!selectedChainType}
        setIsOpen={() => setSelectedChainType(undefined)}
      >
        <div className="divide-y divide-gray-2 px-1">
          <div
            className="flex justify-start gap-x-6 py-3"
            onClick={handleCopyPublicKey}
          >
            <MdContentCopy size={24} />
            <p>{optionsTranslations.copyPublic}</p>
          </div>

          {type === "PRIVATE_KEY" ? (
            <div
              className="flex justify-start gap-x-6 py-3"
              onClick={handleCopyPrivateKey}
            >
              <MdOutlineWarningAmber size={24} />
              <p>{optionsTranslations.copyPrivate}</p>
            </div>
          ) : null}
        </div>
      </BottomSlider>

      <VersionTag />
    </div>
  )
}
