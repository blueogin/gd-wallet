"use client"

import React, { useState } from "react"
import { BsCaretDownFill } from "react-icons/bs"

import { useTranslation } from "translations"

import ShareButton from "../../components/share-button/ShareButton"
import { ChainSelectorSliderRow } from "../Home/components/ActivityHistory/ChainSelectorSliderRow"
import styles from "./ReceiveView.module.css"
import { QRCodeWithLogo } from "./components/QRCodeWithLogo"
import {
  AVAILABLE_CHAINS,
  AVAILABLE_CHAINS_IDS,
  getChainName,
} from "@/chain/chains"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { truncateString } from "@/components/Utils/format"
import CopyButton from "@/components/copy-button/CopyButton"
import { useSessionContext } from "@/login"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

const chainIds = AVAILABLE_CHAINS_IDS

export default function ReceiveView() {
  const { translations } = useTranslation()
  const receiveTranslations = translations.receive
  setBottomSheetProps({ title: receiveTranslations.title })
  const [isBottomSliderOpen, setIsBottomSliderOpen] = useState(false)

  const { addresses } = useSessionContext()

  const [currentChain, setCurrentChain] = useState(chainIds[0])
  const chain = AVAILABLE_CHAINS.get(currentChain)
  const currentSignerAddress = chain && addresses?.get(chain.family)

  // Handle case where signer or currentChain might be undefined
  if (!currentSignerAddress || !currentChain) {
    return <div>{receiveTranslations.error}</div>
  }

  return (
    <div className={styles.container}>
      <GradBox
        borderRadius="--radius-16"
        borderColor="--color-dark-grey"
        isSelected={true}
        fullWidth
      >
        <div
          className={styles.selectContainer}
          onClick={() => setIsBottomSliderOpen(true)}
          role="button"
        >
          <ChainIcon chainId={currentChain} />
          <Typography style="16-400">{getChainName(currentChain)}</Typography>
          <BsCaretDownFill
            style={{ transform: isBottomSliderOpen ? "rotate(180deg)" : "" }}
          />
        </div>

        {currentSignerAddress ? (
          <div className={styles.qrCodeContainer}>
            <QRCodeWithLogo
              value={currentSignerAddress ?? ""}
              logo={"/icon.svg"}
            />
          </div>
        ) : null}
        <Typography style="16-400">{receiveTranslations.scan}</Typography>
      </GradBox>

      <GradBox
        borderRadius="--radius-16"
        borderColor="--color-dark-grey"
        fullWidth
      >
        <div className={styles.addressContainer}>
          <Typography style="16-400">
            {truncateString(currentSignerAddress, 8)}
          </Typography>

          <div className={styles.actionBtnsContainer}>
            <ShareButton text={currentSignerAddress} />
            <CopyButton text={currentSignerAddress} />
          </div>
        </div>
      </GradBox>

      <BottomSlider
        isOpen={isBottomSliderOpen}
        setIsOpen={setIsBottomSliderOpen}
      >
        <div className="divide-y divide-gray-2 px-1">
          {chainIds.map((chainId) => {
            return (
              <ChainSelectorSliderRow
                key={chainId}
                chainId={chainId}
                onClick={() => {
                  setCurrentChain(chainId)
                  setIsBottomSliderOpen(false)
                }}
                selected={chainId === currentChain}
              />
            )
          })}
        </div>
      </BottomSlider>
    </div>
  )
}
