"use client"

import { useEffect } from "react"

import { BottomSheetLayoutProps } from "../context/BottomSheetContext"
import { useBottomSheetContext } from "./context"

export const useBottomSheetLayout = ({
  title,
  subtitle,
  onBack,
}: BottomSheetLayoutProps) => {
  const { setTitle, setSubtitle, setOnBack } = useBottomSheetContext()

  useEffect(() => {
    setTitle(title)
    setSubtitle(subtitle)
    setOnBack(onBack)
  }, [title, subtitle, onBack, setTitle, setSubtitle, setOnBack])
}

const useBottomSheetTitle = (title: string | undefined) => {
  const { setTitle } = useBottomSheetContext()

  useEffect(() => {
    setTitle(title)
  }, [title, setTitle])
}

const useBottomSheetSubtitle = (subtitle: string | undefined) => {
  const { setSubtitle } = useBottomSheetContext()

  useEffect(() => {
    setSubtitle(subtitle)
  }, [subtitle, setSubtitle])
}

export const useBottomSheetOnBack = (onBack: (() => void) | undefined) => {
  const { setOnBack } = useBottomSheetContext()

  useEffect(() => {
    setOnBack(onBack)
  }, [onBack, setOnBack])
}
