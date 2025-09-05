"use client"

import { useMemo, useState } from "react"
import Image from "next/image"

import { SecondaryButton } from "@/components/Form/Button/Button"
import MoonPayWidget from "@/components/MoonPay/MoonPayWidget"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { config } from "@/config"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"

import MoonPayLogo from "./moon_pay_logo_background.svg"
import MoonPayText from "./moon_pay_text.svg"

export default function Page() {
  setBottomSheetProps({ title: "MoonPay" })

  const { translations } = useTranslation()
  const sendTranslations = translations.fund
  const [showMoonPayWidget, setShowMoonPayWidget] = useState(false)
  const { signer } = useSessionContext()

  const walletAddresses = useMemo(() => {
    if (signer) {
      const btc =
        config.includeTestnetTokens && signer.BTC_TESTNET
          ? signer.BTC_TESTNET.address
          : signer.BTC.address
      const doge =
        config.includeTestnetTokens && signer.DOGE_TESTNET
          ? signer.DOGE_TESTNET.address
          : signer.DOGE.address

      let solana
      if (signer.SOLANA) {
        if (config.includeTestnetTokens && signer.SOLANA_DEVNET) {
          solana = signer.SOLANA_DEVNET.address
        } else {
          solana = signer.SOLANA.address
        }
      }

      return JSON.stringify({
        eth: signer.EVM.address,
        celo: signer.EVM.address,
        pol_polygon: signer.EVM.address,
        eth_base: signer.EVM.address,
        bnb_bsc: signer.EVM.address,
        eth_optimism: signer.EVM.address,
        sol: solana,
        doge: doge,
        btc: btc,
        ...(solana ? { sol: solana } : {}),
      })
    }
  }, [signer])

  return (
    <>
      {walletAddresses && (
        <MoonPayWidget
          walletAddresses={walletAddresses}
          visible={showMoonPayWidget}
        />
      )}

      <div className="flex justify-center items-center mt-12">
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="relative w-40 h-48">
            <Image
              src={MoonPayLogo}
              alt="Moonpay logo background"
              fill
              sizes="192px"
              className="object-contain"
            ></Image>
          </div>
          <div className="relative w-40 h-16">
            <Image
              src={MoonPayText}
              alt="Moonpay text"
              fill
              sizes="256px"
              className="object-contain"
            ></Image>
          </div>
          <div className="relative w-64 h-32 mt-10 text-center">
            {sendTranslations.mainDisclaimer}
          </div>
        </div>
      </div>
      <div className="fixed m-5 inset-x-0 flex justify-center px-4">
        <div className="w-5/6 max-w-md">
          <SecondaryButton
            onClick={() => {
              setShowMoonPayWidget(true)
            }}
          >
            {sendTranslations.continueButtonText}
          </SecondaryButton>
        </div>
      </div>
    </>
  )
}
