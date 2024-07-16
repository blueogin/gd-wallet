import { ReactNode } from "react"
import { IoMdCloseCircle } from "react-icons/io"

import styles from "./Drawer.module.css"

export default function Drawer(props: {
  children?: ReactNode
  onClose?: () => void
  isOpen?: boolean
}) {
  return (
    <div
      className={[
        styles.wrapper,
        props.isOpen ? styles.open : styles.closed,
      ].join(" ")}
    >
      <IoMdCloseCircle
        size={24}
        className={styles.closeIcon}
        onClick={props.onClose}
      />

      <div className={styles.content}>{props.children}</div>
    </div>
  )
}
