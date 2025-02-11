"use client"

import React, { useMemo, useState } from "react"
import { FaCaretDown } from "react-icons/fa6"

import { ALL, DOGE, DOGE_TESTNET, MAINNETS, getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import ShareButton from "../../components/share-button/ShareButton"
import { ChainSelectorSliderRow } from "../Home/components/ActivityHistory/ChainSelectorSliderRow"
import styles from "./ReceiveView.module.css"
import { QRCodeWithLogo } from "./components/QRCodeWithLogo"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { truncateString } from "@/components/Utils/format"
import CopyButton from "@/components/copy-button/CopyButton"
import { config } from "@/config"
import { useSessionContext } from "@/login"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

const chainIds = config.includeTestnetTokens ? ALL : MAINNETS

export default function ReceiveView() {
  const { translations } = useTranslation()
  const receiveTranslations = translations.receive
  setBottomSheetProps({ title: receiveTranslations.title })
  const [isBottomSliderOpen, setIsBottomSliderOpen] = useState(false)

  const { signer } = useSessionContext()

  const [currentChain, setCurrentChain] = useState(chainIds[0])
  const currentSignerAddress = useMemo(() => {
    switch (currentChain) {
      case DOGE:
        return signer?.DOGE?.address
      case DOGE_TESTNET:
        return signer?.DOGE_TESTNET?.address
      default:
        return signer?.EVM?.address
    }
  }, [currentChain, signer])

  // Handle case where signer or currentChain might be undefined
  if (!signer || !currentChain) {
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
          <FaCaretDown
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
            const chain = { chainId, chainName: getChainName(chainId) }

            return (
              <ChainSelectorSliderRow
                key={chain.chainId}
                chain={chain}
                onClick={() => {
                  setCurrentChain(chainId)
                  setIsBottomSliderOpen(false)
                }}
                selected={chain.chainId === currentChain}
              />
            )
          })}
        </div>
      </BottomSlider>
    </div>
  )
}
