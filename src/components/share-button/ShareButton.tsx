"use client"

import React from "react"

import styles from "./ShareButton.module.css"
import Typography from "@/ui/typography/Typography"

export default function ShareButton(props: { text?: string }) {
  if (!props.text) return null

  const isWebShareSupported =
    typeof window !== "undefined" &&
    window.isSecureContext &&
    navigator.canShare &&
    navigator.canShare({ text: props.text })

  if (!isWebShareSupported) return null

  const handleShare = async () => {
    try {
      await navigator.share({ text: props.text })
    } catch (error) {
      // suppress abort error
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Error sharing:", error)
      }
    }
  }

  return (
    <button className={styles.btn} onClick={handleShare}>
      <Typography style="14-400" color="--color-blue">
        Share
      </Typography>
    </button>
  )
}
