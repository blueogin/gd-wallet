"use client"

import React from "react"

import styles from "./ShareButton.module.css"
import Typography from "@/ui/typography/Typography"

export default function ShareButton(props: { text?: string }) {
  if (!props.text) return null
  return (
    <button
      className={styles.btn}
      onClick={() => {
        navigator.share({ text: props.text })
      }}
    >
      <Typography style="14-400" color="--color-blue">
        Share
      </Typography>
    </button>
  )
}
