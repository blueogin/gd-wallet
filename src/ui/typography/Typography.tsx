import type { ReactNode } from "react"

import { colors } from "../global-styles"
import styles from "./Typography.module.css"

export default function Typography(props: {
  children: ReactNode
  el?: "span" | "div" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  style?:
    | "12-400"
    | "16-600"
    | "12-600"
    | "16-400"
    | "14-400"
    | "14-600"
    | "18-600"
    | "20-600"
    | "24-600"
  color?: keyof typeof colors
  align?: "left" | "center" | "right"
  truncate?: boolean
  noWrap?: boolean
}) {
  const Element = props.el ?? "span"
  const [size, weight] = props.style?.split("-") ?? ["14", "400"]

  const fontSize = size + "px"
  const fontWeight = weight ?? "400"
  const color = colors[props.color ?? "--color-white"]
  const textAlign = props.align ?? "left"
  const whiteSpace = props.noWrap ? "nowrap" : ""

  const text = (
    <Element
      className={[styles.text, props.truncate ? styles.truncate : ""].join(" ")}
      style={{ color, fontSize, fontWeight, textAlign, whiteSpace }}
    >
      {props.children}
    </Element>
  )

  const truncate = (
    <div className={styles.table}>
      <div className={styles.cell}>{text}</div>
    </div>
  )

  return props.truncate ? truncate : text
}
