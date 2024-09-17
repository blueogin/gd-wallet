"use client"

import { useSearchParams } from "next/navigation"

import { useTranslation } from "translations"

import { PrivacyPolicy } from "@/components/Legal/privacyPolicy"
import { TermsOfUse } from "@/components/Legal/terms"
import { BottomSheet } from "@/components/Snippet/BottomSheet/BottomSheet"
import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"
import { useRouteTransition } from "@/hooks/useRouteTransition"

export default function LegalView() {
  const { locale, translations } = useTranslation()
  const searchParams = useSearchParams()

  const onClose = useRouteTransition(`/${locale}`)

  return (
    <BottomSheet
      title={translations.legal.title}
      isOpen={true}
      onClose={onClose}
    >
      <div className="p-6">
        <Tabs activeTab={searchParams.get("tab") ?? undefined}>
          <Tab tabPage="legal" tabId="terms">
            <TermsOfUse />
          </Tab>
          <Tab tabPage="legal" tabId="privacy">
            <PrivacyPolicy />
          </Tab>
        </Tabs>
      </div>
    </BottomSheet>
  )
}
