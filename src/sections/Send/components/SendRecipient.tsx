import { useDebouncedEffect } from "@react-hookz/web"
import { useEffect, useState } from "react"
import {
  FaCircleCheck,
  FaCircleExclamation,
  FaCircleNotch,
} from "react-icons/fa6"
import { MdOutlineQrCodeScanner } from "react-icons/md"

import styles from "../SendView.module.css"
import { setToAddress, setToEns, useFormSnapshot } from "../hooks/form"
import { useSelectedTokens } from "../hooks/transaction"
import { SendRecent } from "./SendRecent"
import { getChainProvider } from "@/chain/provider/provider"
import QrScanner from "@/components/QrScanner/QrScanner"
import PillButton from "@/components/pill-button/PillButton"
import { useTranslation } from "@/translations"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export const SendRecipient = (props: { inert?: boolean }) => {
  const { selectedToken } = useSelectedTokens()
  const { toAddress } = useFormSnapshot()

  const sendTranslations = useTranslation().translations.send

  const [showQrScanner, setShowQrScanner] = useState(false)

  const [addressLike, setAddressLike] = useState(toAddress)
  const [isValidatingAddress, setIsValidatingAddress] = useState(false)

  useEffect(() => {
    setIsValidatingAddress(true)
  }, [addressLike])

  useDebouncedEffect(
    async () => {
      try {
        if (!addressLike || !selectedToken) {
          setToAddress(undefined)
          setToEns(undefined)
          return
        }
        const chainProvider = getChainProvider(selectedToken.chainId)
        if (chainProvider.isValidAddress(addressLike)) {
          setToAddress(addressLike)
          setToEns(undefined)
          return
        }
        const ensAddress = await chainProvider.getAddressForName(addressLike)
        if (ensAddress && chainProvider.isValidAddress(ensAddress)) {
          setToAddress(ensAddress)
          setToEns(addressLike)
          return
        }
        setToAddress(undefined)
        setToEns(undefined)
      } finally {
        setIsValidatingAddress(false)
      }
    },
    [addressLike, selectedToken],
    500,
    15000,
  )

  if (!selectedToken) return null

  const chainProvider = getChainProvider(selectedToken.chainId)
  const toPlaceHolder = sendTranslations.toPlaceholder[chainProvider.family]

  return (
    <>
      <GradBox
        align="start"
        fullWidth
        borderColor="--color-dark-grey"
        disabled={props.inert}
        tabIndex={1}
      >
        <div className={styles.sendRecipientHeader}>
          <Typography style="16-600">
            {showQrScanner ? sendTranslations.scanQrLabel : sendTranslations.to}
          </Typography>

          {showQrScanner ? (
            <PillButton
              label={sendTranslations.closeBtnLabel}
              onClick={() => setShowQrScanner(false)}
            />
          ) : null}
        </div>

        {/* qr scanner */}
        {showQrScanner ? (
          <div className={styles.qrScannerContainer}>
            <QrScanner
              openCamera
              onScan={(result) => {
                setAddressLike(result.split(":")[1] || result)
                setShowQrScanner(false)
              }}
            />
          </div>
        ) : (
          <div className={styles.sendRecipientContainer}>
            <input
              title="Input recipient address"
              readOnly={props.inert}
              className={styles.sendRecipientInput}
              type="text"
              value={addressLike || ""}
              placeholder={toPlaceHolder}
              onChange={(e) => setAddressLike(e.currentTarget.value)}
            />

            {/* validation marks */}
            {props.inert ? null : (
              <div className={styles.validationMarksContainer}>
                {addressLike ? (
                  <div className={styles.validationMarks}>
                    <PillButton
                      label={sendTranslations.clearBtnLabel}
                      onClick={() => setAddressLike(undefined)}
                    />
                    {isValidatingAddress ? (
                      <FaCircleNotch
                        fill="blue"
                        style={{ animation: "spin 1s linear infinite" }}
                        size={18}
                      />
                    ) : toAddress ? (
                      <FaCircleCheck size={18} fill="cyan" />
                    ) : (
                      <FaCircleExclamation size={18} fill="red" />
                    )}
                  </div>
                ) : (
                  <MdOutlineQrCodeScanner
                    size={24}
                    cursor={"pointer"}
                    onClick={() => setShowQrScanner(true)}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </GradBox>

      <SendRecent onSelectAddress={setAddressLike} />
    </>
  )
}
