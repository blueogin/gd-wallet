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

  return (
    <div
      className={`${styles.overlay} ${isMounted ? styles.overlayVisible : ""}`}
      onClick={(e) => {
        setIsOpen(false)
        e.stopPropagation()
      }}
    >
      <div
        className={`${styles.container} ${isVisible ? styles.containerVisible : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={styles.iconContainer}
          onClick={(e) => {
            e.stopPropagation()
            e.preventDefault()
          }}
          onTouchStart={(e) => {
            e.stopPropagation()
            setStartY(e.touches[0].clientY)
          }}
          onTouchEnd={(e) => {
            e.stopPropagation()
            const deltaY = e.changedTouches[0].clientY - startY
            if (deltaY > 100) setIsOpen(false)
          }}
        >
          <Image src={BarIcon} width={40} alt="close" />
        </div>
        {children}
      </div>
    </div>
  )
}
