"use client"

import React from "react"
import { IoCopyOutline } from "react-icons/io5"

import styles from "./CopyButton.module.css"

export default function CopyButton(props: {
  text?: string
  onClick?: () => void
}) {
  const [disabled, setDisabled] = React.useState(false)

  const handleCopy = async () => {
    if (!props.text) return
    navigator.clipboard.writeText(props.text)
    if (props.onClick) props.onClick()
    setDisabled(true)
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setDisabled(false)
  }

  return (
    <IoCopyOutline
      onClick={handleCopy}
      size={138}
      aria-disabled={disabled}
      style={
        disabled
          ? {
              color: "grey",
              cursor: "not-allowed",
              backgroundColor: "lightgrey",
            }
          : undefined
      }
      color={"rgb(26, 133, 255)"}
      className={styles.btn}
    />
  )
}
