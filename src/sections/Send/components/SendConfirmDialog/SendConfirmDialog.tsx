"use client"

import { useEffect } from "react"
import { proxy, subscribe, useSnapshot } from "valtio"

import { SecondaryButton } from "@/components/Form/Button/Button"

import styles from "./SendConfirmDialog.module.css"

export const sendDialogStore = proxy<{
  status: "pending" | "accepted" | "rejected"
  exiting: boolean
}>()

export const openSendDialog = async () => {
  sendDialogStore.status = "pending"
  sendDialogStore.exiting = false

  await new Promise((resolve) => {
    subscribe(sendDialogStore, () => {
      if (sendDialogStore.status !== "pending") {
        resolve(null)
      }
    })
  })

  return sendDialogStore.status as "accepted" | "rejected"
}

export const updateSendDialogStatus = async (
  status: "pending" | "accepted" | "rejected",
) => {
  sendDialogStore.exiting = true
  await new Promise((resolve) => setTimeout(resolve, 200))
  sendDialogStore.status = status
}

export const SendConfirmDialog = (props: {
  children: React.ReactNode
  disableAcceptBtn?: boolean
  acceptBtnLabel?: string
  rejectBtnLabel?: string
}) => {
  const { status, exiting } = useSnapshot(sendDialogStore)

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
        updateSendDialogStatus("rejected")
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
        {props.children}
        <div className={styles.btnBox}>
          <div className={styles.rejectBtnContainer}>
            <button
              className={styles.rejectBtn}
              onClick={() => updateSendDialogStatus("rejected")}
            >
              {props.rejectBtnLabel ?? "Cancel"}
            </button>
          </div>

          <SecondaryButton
            disabled={props.disableAcceptBtn}
            onClick={() => updateSendDialogStatus("accepted")}
          >
            {props.acceptBtnLabel ?? "OK"}
          </SecondaryButton>
        </div>
      </dialog>
    </div>
  )
}
