import { textColors, fontSizes } from "../global-styles"
import styles from "./Input.module.css"

export default function Input(
  props: {
    color?: keyof typeof textColors
    fontSize?: keyof typeof fontSizes
  } & JSX.IntrinsicElements["input"],
) {
  return (
    <input
      className={[styles.input].join(" ")}
      pattern={props.typeof === "number" ? "\\d*" : undefined}
      {...props}
      style={{
        ...props.style,
        color: textColors[props.color ?? "--color-white"],
        fontSize: fontSizes[props.fontSize ?? "--font-size-14"],
      }}
    />
  )
}
