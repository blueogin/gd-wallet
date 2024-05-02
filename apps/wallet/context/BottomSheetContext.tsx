"use client"

import {
  FC,
  PropsWithChildren,
  createContext,
  useCallback,
  useState,
} from "react"

import { throwContextMissing } from "./utils"
import { BottomSheetProps } from "@/components/Snippet/BottomSheet/BottomSheet"

export type BottomSheetLayoutProps = Pick<
  BottomSheetProps,
  "title" | "subtitle" | "onBack"
>

type IBottomSheetContext = BottomSheetLayoutProps & {
  setTitle: (title?: string) => void
  setSubtitle: (subtitle?: string) => void
  setOnBack: (onBack: (() => void) | undefined) => void
}

const throwUserContextMissing = throwContextMissing("BottomSheetContext")

export const BottomSheetContext = createContext<IBottomSheetContext>({
  setTitle: throwUserContextMissing,
  setSubtitle: throwUserContextMissing,
  setOnBack: throwUserContextMissing,
})

const BottomSheetProvider: FC<PropsWithChildren> = ({ children }) => {
  const [title, setTitle] = useState<string>()
  const [subtitle, setSubtitle] = useState<string>()

  const [onBack, setOnBackCallback] = useState<() => void>()
  const setOnBack = useCallback(
    (onBack?: () => void) => {
      setOnBackCallback(() => onBack)
      return () => setOnBackCallback(undefined)
    },
    [setOnBackCallback],
  )

  return (
    <BottomSheetContext.Provider
      value={{
        title,
        setTitle,
        subtitle,
        setSubtitle,
        onBack,
        setOnBack,
      }}
    >
      {children}
    </BottomSheetContext.Provider>
  )
}

export default BottomSheetProvider
