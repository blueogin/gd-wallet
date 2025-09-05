"use client"

import { QRCodeSVG } from "qrcode.react"
import type React from "react"
import { useMemo } from "react"

export type QRCodeWithLogoProps = {
  value: string
  logo: string
}

export const QRCodeWithLogo: React.FC<QRCodeWithLogoProps> = ({
  value,
  logo,
}) => {
  const settings = useMemo(
    () => ({
      src: logo,
      height: 24,
      width: 24,
      excavate: true,
    }),
    [logo],
  )

  return (
    <QRCodeSVG
      value={value}
      size={200}
      includeMargin={true}
      imageSettings={settings}
    />
  )
}
