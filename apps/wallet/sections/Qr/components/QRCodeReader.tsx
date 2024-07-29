import { QrScanner } from "@yudiel/react-qr-scanner"
import { Result } from "@zxing/library"
import React from "react"

type Props = {
  onScan: (result: Result) => void
  onError: (str: Error) => void
}

export const QRCodeReader = React.memo(function QRCodeReader({
  onScan,
  onError,
}: Props) {
  return (
    <>
      <QrScanner
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onResult={(result: any) => onScan(result)}
        onError={onError}
        audio={false}
      />
    </>
  )
})
