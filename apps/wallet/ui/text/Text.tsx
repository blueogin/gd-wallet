import styles from "./Text.module.css"
import { textColors, fontSizes, fontWeights } from "../global-styles"

export default function Text(
  props: {
    fontSize?: keyof typeof fontSizes
    fontWeight?: keyof typeof fontWeights
    color?: keyof typeof textColors
  } & JSX.IntrinsicElements["span"],
) {
  return (
    <span
      className={[styles.wrapper].join(" ")}
      {...props}
      style={{
        ...props.style,
        fontSize: fontSizes[props.fontSize ?? "--font-size-14"],
        fontWeight: fontWeights[props.fontWeight ?? "--font-weight-600"],
        color: textColors[props.color ?? "--color-white"],
      }}
    >
      {props.children}
    </span>
  )
}
