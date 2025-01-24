import { useClickOutside } from "@react-hookz/web"
import { useEffect, useRef, useState } from "react"

import { borderRadii, colors, spacings } from "../global-styles"
import styles from "./GradBox.module.css"

const GradBox = (props: {
  children: React.ReactNode
  borderRadius?: keyof typeof borderRadii
  borderColor?: keyof typeof colors
  padding?: keyof typeof spacings
  fullWidth?: boolean
  align?: "start" | "end"
  onClick?: () => void
  isSelected?: boolean
  disabled?: boolean
  tabIndex?: number
}) => {
  const ref = useRef(null)

  const borderRadius = borderRadii[props.borderRadius || "--radius-8"]
  const borderColor = props.borderColor && colors[props.borderColor]
  const padding = spacings[props.padding || "--spacing-16"]
  const width = props.fullWidth ? "100%" : "auto"
  const alignItems = props.align ? "flex-" + props.align : "center"

  const [isSelected, setIsSelected] = useState(props.isSelected || false)

  useClickOutside(ref, () => {
    if (!props.isSelected) setIsSelected(false)
  })

  useEffect(() => {
    setIsSelected(props.isSelected || false)
  }, [props.isSelected])

  return (
    <div
      className={styles.outerContainer}
      ref={ref}
      tabIndex={props.tabIndex}
      style={{
        borderRadius,
        background: isSelected && !props.disabled ? undefined : borderColor,
        width,
        pointerEvents: props?.disabled ? "none" : "auto",
      }}
      onClick={() => {
        setIsSelected(true)
        if (props.onClick) props.onClick()
      }}
      onBlur={!props.disabled ? () => setIsSelected(false) : undefined}
      onFocus={!props.disabled ? () => setIsSelected(true) : undefined}
    >
      <div
        className={styles.innerContainer}
        style={{ borderRadius, padding, alignItems }}
      >
        {props.children}
      </div>
    </div>
  )
}

GradBox.displayName = "GradBox"
export default GradBox
