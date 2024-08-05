import { ReactNode, useState } from "react"

import styles from "./Drawer.module.css"

export default function Drawer(props: {
  children?: ReactNode
  onClose?: () => void
  isOpen?: boolean
}) {
  const [isClosing, setIsClosing] = useState(false)
  const [swipeStartY, setSwipeStartY] = useState(0)

  const handleOnClose = async () => {
    setIsClosing(true)
    await new Promise((resolve) => setTimeout(resolve, 300))
    props.onClose && props.onClose()
    setIsClosing(false)
  }

  if (!props.isOpen) return null

  return (
    <div
      className={[styles.wrapper].join(" ")}
      onClick={(e) => {
        handleOnClose()
        e.stopPropagation()
      }}
    >
      <div
        className={[styles.children, isClosing ? styles.closing : ""].join(" ")}
        onClick={(e) => {
          e.stopPropagation()
        }}
      >
        <div
          className={styles.grabHandle}
          onTouchStart={(e) => {
            setSwipeStartY(e.touches[0].clientY)
          }}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - swipeStartY > 10) handleOnClose()
            e.stopPropagation()
          }}
        />

        {props.children}
      </div>
    </div>
  )
}
