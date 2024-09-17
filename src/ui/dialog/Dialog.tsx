"use client"

import Image from "next/image"
import { useEffect } from "react"
import { FaRegCircleXmark } from "react-icons/fa6"
import { useSnapshot } from "valtio"

import { dialogStore, updateStatus } from "./dialogStore"
import styles from "./styles.module.css"
import Typography from "@/ui/typography/Typography"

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
      onClick={(e) => {
        updateStatus("rejected")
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
          onClick={() => updateStatus("rejected")}
        />
        <h1 className={styles.dialogTitle}>{dialogSnap.title}</h1>
        {dialogSnap.imgSrc && (
          <div className={styles.imageContainer}>
            <Image
              src={dialogSnap.imgSrc}
              alt={dialogSnap.imgCaption || ""}
              width={64}
              height={64}
            />
            <Typography style="12-400">{dialogSnap.imgCaption}</Typography>
          </div>
        )}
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
