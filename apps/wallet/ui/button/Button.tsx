import { ReactNode } from "react"

import styles from "./Button.module.css"
import { fontSizes, textColors } from "@/ui/global-styles"

export default function Button(
  props: {
    children: ReactNode
    fontSize?: keyof typeof fontSizes
    backgroundColor?: keyof typeof textColors
    color?: keyof typeof textColors
  } & JSX.IntrinsicElements["button"],
) {
  return (
    <button
      className={styles.button}
      {...props}
      style={{
        ...props.style,
        fontSize: fontSizes[props.fontSize ?? "--font-size-14"],
        color: textColors[props.color ?? "--color-white"],
        backgroundColor: textColors[props.backgroundColor ?? "--color-blue"],
      }}
    >
      {props.children}
    </button>
  )
}
