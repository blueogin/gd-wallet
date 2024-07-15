import { ReactNode } from "react"
import styles from "./Drawer.module.css"
import { IoMdCloseCircle } from "react-icons/io"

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
