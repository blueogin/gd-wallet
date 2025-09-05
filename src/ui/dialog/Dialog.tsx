"use client"

import { useEffect } from "react"
import Image from "next/image"
import { BsXCircle } from "react-icons/bs"
import { useSnapshot } from "valtio"

import Typography from "@/ui/typography/Typography"

import { dialogStore, updateStatus } from "./dialogStore"
import styles from "./styles.module.css"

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
        <BsXCircle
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
