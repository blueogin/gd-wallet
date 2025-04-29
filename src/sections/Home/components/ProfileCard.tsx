"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { IoMdCheckmark } from "react-icons/io"
import { IoCopyOutline } from "react-icons/io5"
import Jazzicon, { jsNumberForAddress } from "react-jazzicon"

import { ChainSelectorSliderRow } from "./ActivityHistory/ChainSelectorSliderRow"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { AVAILABLE_CHAINS, AVAILABLE_CHAINS_IDS } from "@/chain/chains"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import copyButtonStyle from "@/components/copy-button/CopyButton.module.css"
import { useSessionContext } from "@/login"
import { CurrencyCode, useCurrency } from "@/stores/currencyStore"
import { useTranslation } from "@/translations"
import { createNotification } from "@/ui/notifications/notificationStore"

type ProfileCardProps = {
  userName?: string
  profileImage?: string
  aggregatedUsdValue?: string
  isLoadingValue?: boolean
  onClickOptions?: () => void
}

export const ProfileCard = ({
  userName,
  profileImage,
  aggregatedUsdValue,
  isLoadingValue,
}: ProfileCardProps) => {
  const { translations } = useTranslation()
  const { signer, addresses } = useSessionContext()
  const { captureEvent } = useAnalytics()
  const [isBottomSliderOpen, setIsBottomSliderOpen] = useState(false)
  const [isCurrencySliderOpen, setIsCurrencySliderOpen] = useState(false)
  const [cachedSrc, setCachedSrc] = useState<string | null>(null)
  const [isLoadingImage, setIsLoadingImage] = useState(false)

  // Using the useCurrency hook to access all currency-related functionality
  const {
    availableCurrencies,
    selectedCurrency,
    convertUsdValue,
    selectCurrency,
    currencySymbols,
  } = useCurrency()

  useEffect(() => {
    if (!profileImage) return

    setIsLoadingImage(true)
    getCachedProfileImage(profileImage)
      .then((src) => setCachedSrc(src))
      .finally(() => setIsLoadingImage(false))
  }, [profileImage])

  const handleCurrencyChange = (currency: string) => {
    selectCurrency(currency as CurrencyCode)
    setIsCurrencySliderOpen(false)
  }

  const handleCopyPublicKey = async (chainId: number) => {
    const chain = AVAILABLE_CHAINS.get(chainId)
    const address = chain && addresses?.get(chain?.family)
    if (!address) {
      return
    }
    navigator.clipboard.writeText(address)
    captureEvent({
      type: AnalyticsEventTypes.PublicKeyCopied,
      family: chain.family,
    })
    createNotification({
      message: translations.options.copiedPublicKey,
      status: "success",
      autoClose: true,
    })
  }

  return (
    <div
      className={[
        "bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px relative rounded-2xl",
        isLoadingValue || isLoadingImage ? "animate-pulse" : "",
      ].join(" ")}
    >
      <div className="flex bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to blur-xl absolute -z-10 stick-to-parent" />
      <div className="flex flex-col p-5 rounded-2xl bg-black">
        <div className="flex flex-col gap-8">
          <div className="flex gap-3 justify-between">
            <div className="flex items-center gap-3">
              {cachedSrc ? (
                <Image
                  alt={userName ?? ""}
                  src={cachedSrc}
                  unoptimized
                  placeholder="empty"
                  height={34}
                  width={34}
                  style={{
                    borderRadius: "50%",
                    height: "34px",
                    width: "34px",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <Jazzicon
                  diameter={34}
                  seed={jsNumberForAddress(signer?.EVM.address ?? "")}
                />
              )}
              <div className="items-start sentry-mask">
                <h5>{userName}</h5>
              </div>
            </div>
          </div>

          <div
            className="flex gap-3 justify-between items-end cursor-pointer"
            onClick={() => setIsCurrencySliderOpen(true)}
          >
            <div className="text-4xl text-gradient-color">
              <span className="font-semibold">
                {convertUsdValue(aggregatedUsdValue)}
              </span>
            </div>
          </div>

          <div className="absolute top-5 right-5 justify-center">
            <IoCopyOutline
              size={138}
              color={"rgb(26, 133, 255)"}
              className={copyButtonStyle.btn}
              onClick={() => setIsBottomSliderOpen(true)}
            />
          </div>
        </div>
      </div>
      <BottomSlider
        isOpen={isBottomSliderOpen}
        setIsOpen={setIsBottomSliderOpen}
      >
        <div className="divide-y divide-gray-2 px-1">
          {AVAILABLE_CHAINS_IDS.map((chainId) => {
            return (
              <ChainSelectorSliderRow
                key={chainId}
                chainId={chainId}
                onClick={() => {
                  handleCopyPublicKey(chainId)
                  setIsBottomSliderOpen(false)
                }}
                selected={false}
              />
            )
          })}
        </div>
      </BottomSlider>

      {/* Currency Selector Slider */}
      <BottomSlider
        isOpen={isCurrencySliderOpen}
        setIsOpen={setIsCurrencySliderOpen}
      >
        <div className="divide-y divide-gray-2 px-1">
          {availableCurrencies.map((currency) => (
            <div
              key={currency}
              className="flex items-center justify-between py-4 px-2 hover:bg-gray-800/10 cursor-pointer"
              onClick={() => handleCurrencyChange(currency)}
            >
              <div className="flex items-center gap-2">
                {currencySymbols[currency] && (
                  <span className="text-2xl font-medium text-gradient-color mr-1">
                    {currencySymbols[currency]}
                  </span>
                )}
                <span className="font-medium">{currency}</span>
              </div>
              {selectedCurrency === currency && (
                <IoMdCheckmark size={32} color={"white"} />
              )}
            </div>
          ))}
        </div>
      </BottomSlider>
    </div>
  )
}

async function getCachedProfileImage(imageUrl: string): Promise<string | null> {
  const cache = await caches.open("profile-images")
  const cachedResponse = await cache.match(imageUrl)
  const CACHE_MAX_AGE = 24 * 3600 * 1000

  if (cachedResponse) {
    const cacheTimestamp = cachedResponse.headers.get("time")
    if (cacheTimestamp) {
      const isCacheValid =
        Date.now() - new Date(cacheTimestamp).getTime() < CACHE_MAX_AGE

      if (isCacheValid) {
        return URL.createObjectURL(await cachedResponse.blob())
      }
    }
  }

  let networkResponse: Response
  try {
    networkResponse = await fetch(imageUrl)
    if (!networkResponse.ok) {
      console.error("Error fetching profile image:", networkResponse.status)
      return null
    }
  } catch (error) {
    console.error("Error fetching profile image:", error)
    return null
  }

  const blob = await networkResponse.blob()
  const responseWithTimestamp = new Response(blob, {
    headers: { time: new Date().toUTCString() },
  })

  await cache.put(imageUrl, responseWithTimestamp.clone())
  const updatedCache = await cache.match(imageUrl)
  if (!updatedCache) return null

  return URL.createObjectURL(await updatedCache.blob())
}
