"use client"

import { Route } from "@lifi/sdk"
import { useEffect } from "react"
import { FaRegCircleXmark } from "react-icons/fa6"
import { useSnapshot } from "valtio"

import { RouteBox } from "../RouteBox/RouteBox"
import styles from "./styles.module.css"
import { swapDialogStore, updateSwapDialogStatus } from "./swapDialogStore"

const stringify = (data: unknown) => JSON.stringify(data, null, 2)

export const ConfirmSwapDialog = () => {
  const dialogSnap = useSnapshot(swapDialogStore)

  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [])

  if (dialogSnap.status !== "pending") return null
  return (
    <div
      className={styles.dialogOverlay}
      onClick={(e) => {
        updateSwapDialogStatus("rejected")
        e.stopPropagation()
      }}
    >
      <dialog
        className={[
          styles.dialogContainer,
          dialogSnap.exiting && styles.dialogContainerExiting,
        ].join(" ")}
        onClick={(e) => e.stopPropagation()}
      >
        <FaRegCircleXmark
          className={styles.closeBtn}
          onClick={() => updateSwapDialogStatus("rejected")}
        />
        <h1 className={styles.dialogTitle}>{dialogSnap.title}</h1>

        {dialogSnap.message ? (
          <pre className={styles.message}>{stringify(dialogSnap.message)}</pre>
        ) : null}

        {dialogSnap.route ? (
          <RouteBox route={dialogSnap.route as Route} hideExpand={true} />
        ) : null}

        <div className={styles.btnBox}>
          {dialogSnap.rejectBtnText && (
            <div className={styles.rejectBtnContainer}>
              <button
                className={styles.rejectBtn}
                onClick={() => updateSwapDialogStatus("rejected")}
              >
                {dialogSnap.rejectBtnText}
              </button>
            </div>
          )}
          <button
            className={styles.acceptBtn}
            onClick={() => updateSwapDialogStatus("accepted")}
          >
            {dialogSnap.acceptBtnText}
          </button>
        </div>
      </dialog>
    </div>
  )
}
