import Image from "next/image"
import { useEffect, useState } from "react"

import BarIcon from "../../Icons/bar.svg"

export const BottomSlider = (props: {
  isOpen: boolean
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>
  children: React.ReactNode
}) => {
  const [startY, setStartY] = useState(0)

  useEffect(() => {
    if (typeof window !== "undefined") {
      document.body.style.overflow = props.isOpen ? "hidden" : "auto"
    }

    return () => {
      document.body.style.overflow = "auto"
    }
  }, [props.isOpen])

  const [dragDistance, setDragDistance] = useState(0)

  return (
    <div
      style={{
        maxWidth: "100%",
        visibility: props.isOpen ? "visible" : "hidden",
        transform: props.isOpen ? "opacity(0.1)" : "opacity(0)",
        transition: "all 0.3s",
      }}
      className="fixed top-0 left-0 right-0 bottom-0 bg-black bg-opacity-70 z-50"
      onClick={() => {
        props.setIsOpen(false)
      }}
    >
      <div
        onTouchStart={(e) => {
          setStartY(e.touches[0].clientY)
        }}
        onTouchMove={(e) => {
          const distance = e.touches[0].clientY - startY
          setDragDistance(distance)
        }}
        onTouchEnd={(e) => {
          if (e.changedTouches[0].clientY - startY > 100) props.setIsOpen(false)
          setDragDistance(0) // Reset drag distance after touch ends
        }}
        style={{
          visibility: props.isOpen ? "visible" : "hidden",
          width: 768,
          maxWidth: "100%",
          maxHeight: "100%",
          background: "linear-gradient(180deg, #1e1e1e 0%, #000000 100%)",
          borderRadius: "11px",
          padding: "16px 24px",
          transform: props.isOpen
            ? `translateY(${dragDistance}%)`
            : "translateY(100%)",
          transition: "all 0.3s",
        }}
        className="divide-y-reverse divide-gray-2 px-1 text-sm fixed bottom-0 left-0 right-0 m-auto"
        autoFocus
      >
        <div className="flex align-center justify-center mb-2">
          <Image src={BarIcon} width={40} alt="close" />
        </div>
        {props.children}
      </div>
    </div>
  )
}

export const SliderRow = ({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) => {
  return (
    <div className="flex items-center justify-between gap-x-6 py-2">
      <div className="text-gray-5">{label}</div>
      <div className="flex flex-wrap gap-x-2 items-center">{children}</div>
    </div>
  )
}

export const TwoElementStacked = ({
  el1,
  el2,
}: {
  el1: React.ReactNode
  el2: React.ReactNode
}) => {
  return (
    <div className="flex flex-col">
      <div>{el1}</div>
      <div className="text-gray-5 text-right text-xs">{el2}</div>
    </div>
  )
}
