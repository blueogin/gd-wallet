"use client"

import { PropsWithChildren, useCallback, useEffect, useState } from "react"

import { resetFormData } from "./hooks/form"
import { useGetLayoutMainButton } from "./hooks/layoutMainButton"
import { SecondaryButton } from "@/components/Form/Button/Button"

export default function SendView(props: PropsWithChildren) {
  return <Layout {...props} />
}

function Layout({ children }: PropsWithChildren) {
  const { label, disabled, onNext } = useGetLayoutMainButton()
  const [loading, setLoading] = useState(false)
  const onNextLoading = useCallback(async () => {
    if (!onNext) return
    setLoading(true)
    try {
      await onNext()
    } finally {
      setLoading(false)
    }
  }, [onNext])

  useEffect(() => {
    return () => {
      resetFormData()
    }
  }, [])

  return (
    <div className="flex flex-col p-6 h-full">
      {children}
      <div className="mt-auto mb-5">
        <SecondaryButton
          loading={loading}
          disabled={disabled}
          onClick={onNextLoading}
        >
          {label}
        </SecondaryButton>
      </div>
    </div>
  )
}
