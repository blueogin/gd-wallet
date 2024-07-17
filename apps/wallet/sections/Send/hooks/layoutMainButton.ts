"use client"

import { useEffect } from "react"
import { proxy, useSnapshot } from "valtio"

type LayoutMainButtonProps = {
  label: string
  disabled: boolean
  onNext?: () => unknown | Promise<unknown>
}

const layoutMainButtonState = proxy<LayoutMainButtonProps>({
  label: "Next",
  disabled: true,
})

export const useGetLayoutMainButton = () => useSnapshot(layoutMainButtonState)
export const useLayoutMainButton = ({
  label,
  disabled,
  onNext,
}: Partial<LayoutMainButtonProps>) => {
  useEffect(() => {
    if (label !== undefined) {
      layoutMainButtonState.label = label
    }
    if (disabled !== undefined) {
      layoutMainButtonState.disabled = disabled
    }
    if (onNext !== undefined) {
      layoutMainButtonState.onNext = onNext
    }
  }, [disabled, label, onNext])
}
