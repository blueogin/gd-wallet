"use client"

// import { useTranslation } from "translations"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import WelcomeRewards from "@/components/WelcomeRewards/WelcomeRewards"

export default function Page() {
  // const { translations } = useTranslation()
  useBottomSheetLayout({
    title: "Welcome Rewards",
  })

  return <WelcomeRewards />
}
