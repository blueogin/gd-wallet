"use client"

import { useRouter } from "next/navigation"

import { localeKey } from "translations"

import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { config } from "@/config"
import { useEffectOnce } from "@/hooks/utils"
import { useTorusLogin } from "@/login"

export default function Page() {
  const router = useRouter()
  const { network, web3AuthClientId } = config.torus
  const connect = useTorusLogin(network, web3AuthClientId)

  useEffectOnce(() => {
    const locale = window.sessionStorage.getItem(localeKey)
    const goToHome = () => router.push(`/${locale}`, { scroll: false })
    connect().then(goToHome)
  }, [connect])

  return (
    <div className="h-screen flex items-center justify-center">
      <LoadingSpinner />
    </div>
  )
}
