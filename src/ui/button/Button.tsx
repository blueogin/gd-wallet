import { ReactNode } from "react"

import styles from "./Button.module.css"
import { colors, fontSizes } from "@/ui/global-styles"

export default function Button(
  props: {
    children: ReactNode
    fontSize?: keyof typeof fontSizes
    bgColors?: keyof typeof colors
    color?: keyof typeof colors
  } & JSX.IntrinsicElements["button"],
) {
  return (
    <button
      className={styles.button}
      {...props}
      style={{
        ...props.style,
        fontSize: fontSizes[props.fontSize ?? "--font-size-14"],
        color: colors[props.color ?? "--color-white"],
        backgroundColor: colors[props.bgColors ?? "--color-blue"],
      }}
    >
      {props.children}
    </button>
  )
}
