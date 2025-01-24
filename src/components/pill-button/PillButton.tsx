"use client"

import React from "react"

import styles from "./PillButton.module.css"
import Typography from "@/ui/typography/Typography"

export default function PillButton(props: {
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!props.onClick) return
    props.onClick()
    e.stopPropagation()
  }

  return (
    <button
      type="button"
      className={styles.pillBtn}
      onClick={handleClick}
      disabled={props.disabled}
    >
      <Typography
        style="12-600"
        color={props.disabled ? "--color-dark-grey" : "--color-blue"}
      >
        {props.label}
      </Typography>
    </button>
  )
}
