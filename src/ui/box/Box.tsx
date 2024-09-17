import { colors } from "../global-styles"
import styles from "./Box.module.css"

export default function Box(
  props: {
    isSelected?: boolean
    isDisabled?: boolean
    backgroundColor?: keyof typeof colors
  } & JSX.IntrinsicElements["div"],
) {
  return (
    <div
      className={[
        styles.wrapper,
        props.isSelected && styles.selected,
        props.isDisabled && styles.disabled,
      ].join(" ")}
      {...props}
      style={{
        backgroundColor: colors[props.backgroundColor ?? "--color-black"],
      }}
    >
      {props.children}
    </div>
  )
}
