"use client"

import { parseUri } from "@walletconnect/utils"
import { Scanner } from "@yudiel/react-qr-scanner"
import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react"
import { MdOutlineQrCodeScanner } from "react-icons/md"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import style from "./WalletConnectView.module.css"
import { SessionsStatus } from "./components/SessionsStatus/SessionsStatus"
import { walletConnectState } from "./store/walletConnectStore"
import { PrimaryButton } from "@/components/Form/Button/Button"
import { Input } from "@/components/Form/Input/Input"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { sessionState } from "@/login/context/SessionContext/storage"
import { useNotifications } from "@/ui/notifications/useNotifications"
import Typography from "@/ui/typography/Typography"

export default function WalletConnectView() {
  setBottomSheetProps({ title: "WalletConnect" })
  const { translations } = useTranslation()
  const [wcUri, setUri] = useState("")
  const { createNotification } = useNotifications()
  const [isLoading, setIsLoading] = useState(false)
  const [isCameraOpen, setCameraOpen] = useState(false)
  const [isCameraAllowed, setIsCameraAllowed] = useState<boolean | undefined>()

  useEffect(() => {
    if (isCameraOpen) {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then(() => setIsCameraAllowed(true))
        .catch(() => setIsCameraAllowed(false))
    }
  }, [isCameraOpen])

  const {
    initializeWalletConnect,
    refreshSessions,
    walletConnectInstance,
    sessions,
  } = useSnapshot(walletConnectState)

  const { session } = useSnapshot(sessionState)

  const onUriChange = ({ target }: ChangeEvent<HTMLInputElement>) =>
    setUri(target.value)

  useEffect(() => {
    if (session) {
      initializeWalletConnect(session.signer.EVM)
    }
  }, [session])

  const uriValid = useMemo(() => {
    const parsedUri = parseUri(wcUri)
    return (
      wcUri.length > 0 &&
      parsedUri.version > 0 &&
      parsedUri.topic.length > 0 &&
      parsedUri.symKey.length > 0
    )
  }, [wcUri])

  const onConnect = useCallback(async () => {
    if (
      !walletConnectInstance ||
      walletConnectInstance === "initializing" ||
      !uriValid
    ) {
      throw new Error("WalletConnect not initialized or invalid URI")
    }
    const { topic: pairingTopic } = parseUri(wcUri)
    // if for some reason, the proposal is not received, we need to close the modal when the pairing expires (5mins)
    const pairingExpiredListener = ({ topic }: { topic: string }) => {
      if (pairingTopic === topic) {
        createNotification({
          message: "Pairing expired. Please try again with new Connection URI",
          status: "error",
          autoClose: true,
        })
        walletConnectInstance.core.pairing.events.removeListener(
          "pairing_expire",
          pairingExpiredListener,
        )
      }
    }
    walletConnectInstance.once("session_proposal", () => {
      walletConnectInstance.core.pairing.events.removeListener(
        "pairing_expire",
        pairingExpiredListener,
      )
    })

    try {
      setIsLoading(true)
      walletConnectInstance.core.pairing.events.on(
        "pairing_expire",
        pairingExpiredListener,
      )
      await walletConnectInstance.pair({ uri: wcUri })
    } catch (error) {
      console.error("Pairing failed", error)
      createNotification({
        message: "Pairing failed. Please try again with new Connection URI",
        status: "error",
        autoClose: true,
      })
    } finally {
      refreshSessions()
      setIsLoading(false)
      setUri("")
    }
  }, [wcUri, walletConnectInstance])

  if (sessions.length > 0) {
    return <SessionsStatus />
  }

  if (walletConnectInstance === "initializing") {
    return <LoadingSpinner />
  }

  const QrScanner = () => {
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
        <Scanner
          onScan={(barcodes) => {
            setUri(barcodes[0].rawValue)
            setCameraOpen(false)
          }}
          onError={() => {
            createNotification({
              message: "Error getting camera feed",
              status: "error",
              autoClose: true,
            })
            setCameraOpen(false)
          }}
        />
      )
    }

    if (isCameraAllowed === undefined) {
      return <LoadingSpinner />
    }
  }

  return (
    <div className={style.walletConnectView}>
      <div className={style.walletConnectQrScanner}>
        <QrScanner />
      </div>

      <Input
        type="input"
        label={translations.walletConnect.wcUriName}
        value={wcUri}
        placeholder={translations.walletConnect.wcUriPlaceholder}
        isValid={uriValid}
        onChange={onUriChange}
      />
      <PrimaryButton
        loading={isLoading}
        onClick={onConnect}
        disabled={!uriValid}
      >
        {translations.walletConnect.connectBtnText}
      </PrimaryButton>
    </div>
  )
}
