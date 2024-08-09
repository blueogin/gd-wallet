"use client"

import { Result } from "@zxing/library"
import { useRouter } from "next/navigation"
import React, { useEffect, useState } from "react"

import { useTranslation } from "translations"

import { QRCodeReader } from "./components/QRCodeReader"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"

export default function QrView() {
  const { locale, translations } = useTranslation()
  const router = useRouter()
  const { captureEvent } = useAnalytics()
  setBottomSheetProps({ title: "QR Code Scanner" })
  const [URI, setURI] = useState<string | null>(null)
  const [isCameraAllowed, setIsCameraAllowed] = useState<boolean | undefined>()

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

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(() => setIsCameraAllowed(true))
      .catch(() => setIsCameraAllowed(false))
  }, [])
  // This is set to clear QR BottomSheet before
  // re-opening send Bottomsheet
  useEffect(() => {
    if (URI !== null) {
      router.push(URI, { scroll: false })
      setURI(null)
    }
  }, [URI, router])

  if (isCameraAllowed === undefined) {
    return <LoadingSpinner />
  }

  if (isCameraAllowed === false) {
    return (
      <div className="flex flex-col p-4 my-8 h-full gap-y-5 text-center">
        <h3>{translations.qrReader.cameraAccessDeniedTitle}</h3>
        <p>{translations.qrReader.cameraAccessDeniedBody}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col p-4 h-full">
      <QRCodeReader onScan={onScan} onError={onError} />
    </div>
  )
}
