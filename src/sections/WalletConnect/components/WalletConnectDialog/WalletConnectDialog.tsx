"use client"

import { useEffect } from "react"
import { useSnapshot } from "valtio"

import {
  updateWalletConnectDialogStatus,
  type WalletConnectDialog as WalletConnectDialogType,
  walletConnectDialogStore,
} from "../../store/walletConnectDialogStore"
import { ErrorDialog } from "./ErrorDialog"
import { GenericDialog } from "./GenericDialog"
import { SessionProposalDialog } from "./SessionProposalDialog"
import { SessionRequestDialog } from "./SessionRequestDialog"
import styles from "./WalletConnectDialog.module.css"

const renderDialog = (dialog: WalletConnectDialogType) => {
  switch (dialog.type) {
    case "sessionProposal":
      return <SessionProposalDialog sessionProposal={dialog.sessionProposal} />
    case "sessionRequest":
      return <SessionRequestDialog sessionRequest={dialog.sessionRequest} />
    case "generic":
      return <GenericDialog title={dialog.title} bodyText={dialog.bodyText} />
    case "error":
      return <ErrorDialog errorText={dialog.errorText} />
  }
}

export const WalletConnectDialog = () => {
  const { dialog, status, exiting } = useSnapshot(walletConnectDialogStore)

  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [])

  if (status !== "pending") return null

  return (
    <div
      className={styles.dialogOverlay}
      onClick={(e) => {
        updateWalletConnectDialogStatus("rejected")
        e.stopPropagation()
      }}
    >
      <dialog
        className={[
          styles.dialogContainer,
          exiting && styles.dialogContainerExiting,
        ].join(" ")}
        onClick={(e) => e.stopPropagation()}
      >
        {renderDialog(dialog as WalletConnectDialogType)}

        <div className={styles.btnBox}>
          {dialog.rejectBtnText ? (
            <div className={styles.rejectBtnContainer}>
              <button
                className={styles.rejectBtn}
                onClick={() => updateWalletConnectDialogStatus("rejected")}
              >
                {dialog.rejectBtnText}
              </button>
            </div>
          ) : null}
          <button
            className={styles.acceptBtn}
            onClick={() => updateWalletConnectDialogStatus("accepted")}
          >
            {dialog.acceptBtnText}
          </button>
        </div>
      </dialog>
    </div>
  )
}
