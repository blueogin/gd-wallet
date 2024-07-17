"use client"

import React from "react"

import { useTranslation } from "translations"

import { CopyButton } from "@/components/Form/Button/Button"
import { QRCodeWithLogo } from "@/components/QR/QRCodeWithLogo"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"
import { truncateString } from "@/components/Utils/format"
import { useSessionContext } from "@/login"

export default function ReceiveView() {
  const { translations } = useTranslation()
  const receiveTranslations = translations.receive
  setBottomSheetProps({ title: receiveTranslations.title })

  const { signer } = useSessionContext()
  const evmAddress = signer?.EVM.address
  const [copied, handleCopy] = useClipboardCopy(evmAddress)
  const sendRequest = evmAddress && `ethereum:${evmAddress}`

  return (
    <div className="flex flex-col p-6 h-full items-center justify-center gap-4">
      <div className="gradient-background rounded-2xl w-full">
        <div className="bg-black rounded-2xl p-4 pt-6 items-center justify-center flex flex-col gap-6">
          <div>
            {sendRequest && (
              <QRCodeWithLogo
                value={sendRequest}
                logo={"/GoodDollarLogo_400x400.jpeg"}
              />
            )}
          </div>
          <div>{receiveTranslations.scan}</div>
        </div>
      </div>

      <div className="border-gray-3 border rounded-2xl p-4 w-full">
        <div className="flex gap-4 justify-between items-center">
          {evmAddress && truncateString(evmAddress, 14)}
          <CopyButton onClick={handleCopy} disabled={copied} />
        </div>
      </div>
    </div>
  )
}
