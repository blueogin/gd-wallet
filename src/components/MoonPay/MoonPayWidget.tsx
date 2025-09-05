import { useMemo } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { MoonPayProvider } from "@moonpay/moonpay-react"

import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { config } from "@/config"
import { useTranslation } from "@/translations"

export default function MoonPayWidget({
  walletAddresses,
  visible,
}: {
  walletAddresses: string
  visible: boolean
}) {
  const { captureEvent } = useAnalytics()
  const router = useRouter()
  const { locale } = useTranslation()

  const MoonPayBuyWidget = dynamic(
    () => import("@moonpay/moonpay-react").then((mod) => mod.MoonPayBuyWidget),
    { ssr: false },
  )

  const handleGetSignature = async (url: string): Promise<string> => {
    const response = await fetch(`/api/moonpay/sign`, {
      method: "POST",
      body: JSON.stringify({ url: url }),
    })
    if (response.status !== 200) {
      throw new Error("Something went wrong while signing url")
    }

    const parsedResponse = (await response.json()) as string
    return parsedResponse
  }

  const handleOnClose = async () => {
    router.push(`/${locale}`)
  }

  const redirectUrl = useMemo(() => {
    if (locale) {
      // The MoonPayBuyWidget expects a URL encoded value
      const url = window.location.href.split("/")
      const protocol = url[0]
      const origin = url[2]
      return `${protocol}//${origin}/${locale}`
    }
  }, [locale])

  return (
    <MoonPayProvider apiKey={config.moonPayConfig.apiKey} debug>
      <MoonPayBuyWidget
        variant="overlay"
        baseCurrencyCode="usd"
        baseCurrencyAmount="100"
        defaultCurrencyCode="btc"
        visible={visible}
        showAllCurrencies="true"
        onUrlSignatureRequested={handleGetSignature}
        walletAddresses={walletAddresses}
        onTransactionCreated={async (event) => {
          captureEvent({
            type: AnalyticsEventTypes.MoonPayTransactionCreated,
            baseCurrencyAmount: event.baseCurrencyAmount,
            baseCurrency: event.baseCurrencyCode,
            id: event.id,
          })
        }}
        onClose={handleOnClose}
        redirectURL={redirectUrl}
        onTransactionCompleted={async (event) => {
          captureEvent({
            type: AnalyticsEventTypes.MoonPayTransactionCompleted,
            baseCurrency: event.baseCurrency.code,
            baseCurrencyAmount: event.baseCurrencyAmount,
            cryptoPurchased: event.quoteCurrency.code,
            cryptoPurchasedAmount: event.quoteCurrencyAmount,
            moonPayFeeAmount: event.feeAmount,
            networkFeeAmount: event.networkFeeAmount,
            id: event.id,
          })
        }}
      />
    </MoonPayProvider>
  )
}
