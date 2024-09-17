"use client"

import { useEffect, useState } from "react"
import { MdOutlineQrCodeScanner } from "react-icons/md"
import QrCodeReader from "react-qrcode-reader"

import { useTranslation } from "translations"

import { LoadingSpinner } from "../Snippet/LoadingSpinner"
import style from "./QrScanner.module.css"
import Typography from "@/ui/typography/Typography"

type Props = {
  onScan: (result: string) => void
  openCamera?: boolean
}

export default function QrScanner({ onScan, openCamera = false }: Props) {
  const { translations } = useTranslation()

  const [isCameraOpen, setCameraOpen] = useState(openCamera)
  const [isCameraAllowed, setIsCameraAllowed] = useState<boolean | undefined>()
  useEffect(() => {
    if (isCameraOpen) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          stream.getTracks().forEach((track) => track.stop())
          setIsCameraAllowed(true)
        })
        .catch(() => setIsCameraAllowed(false))
    }
  }, [isCameraOpen])

  if (isCameraAllowed === false) {
    return (
      <>
        <Typography style="20-600" color="--color-red" align="center">
          {translations.qrReader.cameraAccessDeniedTitle}
        </Typography>
        <Typography style="14-400" align="center">
          {translations.qrReader.cameraAccessDeniedBody}
        </Typography>
      </>
    )
  }

  if (!isCameraOpen) {
    return (
      <div
        onClick={() => setCameraOpen(true)}
        className={style.openCammeraButton}
      >
        <MdOutlineQrCodeScanner size={32} />
        <Typography style="16-600">
          {translations.walletConnect.scanQrCode}
        </Typography>
      </div>
    )
  }

  if (isCameraOpen && isCameraAllowed === true) {
    return (
      <QrCodeReader
        delay={100}
        width={500}
        height={500}
        onRead={(qrCode) => {
          onScan(qrCode.data)
          setCameraOpen(false)
        }}
        videoConstraints={{ facingMode: "environment" }}
      />
    )
  }

  if (isCameraAllowed === undefined) {
    return <LoadingSpinner />
  }
}
