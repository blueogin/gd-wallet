"use client"

import { FaRegCircleXmark } from "react-icons/fa6"
import styles from "./styles.module.css"
import { useSnapshot } from "valtio"
import { dialogStore, updateStatus } from "./dialogStore"
import { useEffect } from "react"

export const Dialog = () => {
  const dialogSnap = useSnapshot(dialogStore)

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
      onClick={() => updateStatus("rejected")}
    >
      <dialog
        className={[
          styles.dialogContainer,
          dialogSnap.exiting && styles.dialogContainerExiting,
        ].join(" ")}
      >
        <FaRegCircleXmark
          className={styles.closeBtn}
          onClick={() => updateStatus("rejected")}
        />
        <h1 className={styles.dialogTitle}>{dialogSnap.title}</h1>
        <p className={styles.dialogBodyText}>{dialogSnap?.bodyText}</p>
        <div className={styles.btnBox}>
          {dialogSnap.rejectBtnText && (
            <div className={styles.rejectBtnContainer}>
              <button
                className={styles.rejectBtn}
                onClick={() => updateStatus("rejected")}
              >
                {dialogSnap.rejectBtnText}
              </button>
            </div>
          )}
          <button
            className={styles.acceptBtn}
            onClick={() => updateStatus("accepted")}
          >
            {dialogSnap.acceptBtnText}
          </button>
        </div>
      </dialog>
    </div>
  )
}
