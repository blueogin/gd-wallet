import { ReactNode } from "react"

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
    | "20-600"
    | "24-600"
  color?: keyof typeof colors
  align?: "left" | "center" | "right"
}) {
  const Element = props.el ?? "span"
  const [size, weight] = props.style?.split("-") ?? ["14", "400"]

  const fontSize = size + "px"
  const fontWeight = weight ?? "400"
  const color = colors[props.color ?? "--color-white"]
  const textAlign = props.align ?? "left"

  return (
    <Element
      className={[styles.wrapper].join(" ")}
      style={{ color, fontSize, fontWeight, textAlign }}
    >
      {props.children}
    </Element>
  )
}
