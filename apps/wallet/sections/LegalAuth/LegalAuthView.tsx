"use client"

import { useTranslation } from "translations"

import { PrivacyPolicy } from "@/components/Legal/privacyPolicy"
import { TermsOfUse } from "@/components/Legal/terms"
import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"

export default function LegalAuthView() {
  const { translations } = useTranslation()
  useBottomSheetLayout({
    title: translations.legal.title,
  })

  return (
    <div className="p-6">
      <Tabs>
        <Tab tabPage="legal" tabId="terms">
          <TermsOfUse />
        </Tab>
        <Tab tabPage="legal" tabId="privacy">
          <PrivacyPolicy />
        </Tab>
      </Tabs>
    </div>
  )
}
