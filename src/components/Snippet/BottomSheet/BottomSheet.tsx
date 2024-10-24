import React, { FC, useEffect } from "react"
import { MdArrowBack, MdClose } from "react-icons/md"

export type BottomSheetProps = {
  title?: string
  subtitle?: string
  children: React.ReactNode
  isOpen: boolean
  onClose: () => void
  onBack?: () => void
  className?: string
}

export const BottomSheet: FC<BottomSheetProps> = ({
  children,
  isOpen,
  onClose,
  subtitle,
  title,
  onBack,
  className,
}) => {
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto"
    // scroll to top
    if (isOpen && typeof window !== "undefined") {
      window.scrollTo(0, 0)
    }
  }, [isOpen])
  return (
    <div
      style={{
        height: "100vh",
        top: 0,
      }}
      className={[
        "fixed w-full left-0 transition ease-in-out duration-[400ms] z-10",
        isOpen ? "translate-y" : "translate-y-[100vh]",
        className,
      ].join(" ")}
    >
      <div className="h-full bg-black">
        <div className="flex flex-col h-full max-w-screen-md mx-auto">
          {/* header */}
          <div className="flex bg-gradient-to-b from-[#1B85FF]/40 via-[#6934FF]/20 via-50% to-black h-16 justify-center items-center relative">
            {onBack && (
              <div
                className="cursor-pointer absolute rounded-full left-4"
                onClick={onBack}
              >
                <MdArrowBack size={25} />
              </div>
            )}

            <div className="flex flex-col justify-center items-center">
              {title && <div className="font-bold text-lg">{title}</div>}
              {subtitle && <h6>{subtitle}</h6>}
            </div>

            <div
              className="cursor-pointer rounded-full absolute right-4"
              onClick={onClose}
            >
              <MdClose size={25} />
            </div>
          </div>

          {/* body */}
          <div
            style={{ scrollbarWidth: "none" }}
            className="flex-1 overflow-y-auto scrollbar-hide"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
