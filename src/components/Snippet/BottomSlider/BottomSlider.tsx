import { useEffect, useState } from "react"
import Image from "next/image"

import BarIcon from "../../Icons/bar.svg"
import styles from "./BottomSlider.module.css"

export const BottomSlider = ({
  isOpen,
  setIsOpen,
  children,
}: {
  isOpen: boolean
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>
  children: React.ReactNode
}) => {
  const [startY, setStartY] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true)
      setTimeout(() => setIsVisible(true), 50)
    } else {
      setIsVisible(false)
      const timer = setTimeout(() => setIsMounted(false), 350)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    if (typeof window !== "undefined") {
      document.body.style.overflow = isOpen ? "hidden" : "auto"
    }
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [isOpen])

  if (!isMounted) return null

  const handleOverlayClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsOpen(false)
  }
  const handleContainerClick = (e: React.MouseEvent) => e.stopPropagation()
  const handleTouchStart = (e: React.TouchEvent) =>
    setStartY(e.touches[0].clientY)
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches[0].clientY - startY > 100) setIsOpen(false)
  }

  return (
    <div
      className={`${styles.overlay} ${isMounted ? styles.overlayVisible : ""}`}
      onClick={handleOverlayClick}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`${styles.container} ${isVisible ? styles.containerVisible : ""}`}
        onClick={handleContainerClick}
        autoFocus
      >
        <div className={styles.iconContainer}>
          <Image src={BarIcon} width={40} alt="close" />
        </div>
        {children}
      </div>
    </div>
  )
}
