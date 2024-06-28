"use client"

import { atom, useAtom, useSetAtom } from "jotai"
import { useEffect } from "react"

type LayoutMainButtonProps = {
  label: string
  disabled: boolean
  onNext?: () => unknown | Promise<unknown>
}
const layoutMainButtonAtom = atom<LayoutMainButtonProps>({
  label: "Next",
  disabled: true,
})

export const useGetLayoutMainButton = () => useAtom(layoutMainButtonAtom)[0]
export const useLayoutMainButton = ({
  label,
  disabled,
  onNext,
}: Partial<LayoutMainButtonProps>) => {
  const setLayoutMainButton = useSetAtom(layoutMainButtonAtom)
  useEffect(() => {
    setLayoutMainButton((s) => ({
      ...s,
      ...(label !== undefined ? { label } : undefined),
      ...(disabled !== undefined ? { disabled } : undefined),
      ...(onNext !== undefined ? { onNext } : undefined),
    }))
  }, [disabled, label, onNext, setLayoutMainButton])
}
