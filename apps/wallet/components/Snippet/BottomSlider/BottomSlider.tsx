import { animated, useSpring } from "@react-spring/web"
import Image from "next/image"
import { useEffect, useRef } from "react"

import BarIcon from "../../Icons/bar.svg"

export type BottomSliderProps = {
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  children: React.ReactNode
}

/**
 * `BottomSlider` is a React component that renders a bottom slider.
 *
 * @component
 * @param {boolean} props.isOpen A boolean indicating whether the slider is open.
 * @param {function} props.setIsOpen A function to set the `isOpen` state.
 * @param {children} props.children A React node content that is inside of the slider
 * @returns {ReactElement} Returns a React element that represents the bottom slider.
 */
export const BottomSlider = ({
  isOpen,
  setIsOpen,
  children,
}: BottomSliderProps) => {
  const ref = useRef<HTMLDivElement>(null)

  const { y: springY } = useSpring({
    y: isOpen ? 0 : window.innerHeight,
    onRest: () => {
      if (!isOpen) {
        ref.current?.scrollTo(0, 0)
      }
    },
  })

  // Closes slider when user slides down.
  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const touchY = event.touches[0].clientY
    if (touchY < window.innerHeight) {
      if (touchY > 100) {
        setIsOpen(false)
      }
    }
  }

  // Closes slider when user clicks outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [ref, setIsOpen])

  return (
    <>
      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            zIndex: 999,
          }}
        />
      )}
      <animated.div
        ref={ref}
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          maxHeight: "100%",
          overflowY: "auto",
          background: "linear-gradient(180deg, #1e1e1e 0%, #000000 100%)",
          borderRadius: "11px",
          padding: "16px 24px",
          transform: springY.to((y) => `translate3d(0, ${y}px, 0)`),
          zIndex: 1000,
          maxWidth: 768,
          margin: "0 auto",
        }}
        onTouchMove={handleTouchMove}
      >
        <div className="flex align-center justify-center mb-2">
          <Image src={BarIcon} width={40} alt="close" />
        </div>
        {children}
      </animated.div>
    </>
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
