"use client"

import { Result } from "@zxing/library"
import { useRouter } from "next/navigation"
import React, { useEffect, useState } from "react"

import { useTranslation } from "translations"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { QRCodeReader } from "@/components/QR/QRCodeReader"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"

export default function QrView() {
  const { locale } = useTranslation()
  const router = useRouter()
  const { captureEvent } = useAnalytics()
  setBottomSheetProps({ title: "QR Code Scanner" })
  const [URI, setURI] = useState<string | null>(null)

  function genSendURI(ethQRLink: string) {
    const appSendLink = `/${locale}/send?to=`
    return ethQRLink.replace("ethereum:", appSendLink)
  }

  const onScan = (result: Result) => {
    const data = result.getText()
    if (data) {
      const sendURI = genSendURI(data)
      captureEvent({ type: AnalyticsEventTypes.ReceiveQRCodeScanned, data })
      setURI(sendURI)
    }
  }

  const onError = (err: Error) => {
    console.error(err)
  }

  // This is set to clear QR BottomSheet before
  // re-opening send Bottomsheet
  useEffect(() => {
    if (URI !== null) {
      router.push(URI, { scroll: false })
      setURI(null)
    }
  }, [URI, router])

  return (
    <div className="flex flex-col p-4 h-full">
      <QRCodeReader onScan={onScan} onError={onError} />
    </div>
  )
}
