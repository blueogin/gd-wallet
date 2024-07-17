"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { MdOutlineQrCodeScanner } from "react-icons/md"
import useSWR from "swr"
import useSWRImmutable from "swr/immutable"

import { getAddressENSName, getENSAddress, isValidAddress } from "ethers-utils"
import { useTranslation } from "translations"

import { setToAddress, setToEns, useFormSnapshot } from "./hooks/form"
import { useLayoutMainButton } from "./hooks/layoutMainButton"
import { Input } from "@/components/Form/Input/Input"
import { RecentHistory } from "@/components/RecentHistory/RecentHistory"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { Fallback } from "@/components/Snippet/Fallback"
import { config } from "@/config"
import { useLedger } from "@/hooks/useLedger"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"

export default function SendStep1View() {
  const { locale, translations } = useTranslation()
  const sendTranslations = translations.send

  // Initalize and prefecth
  setBottomSheetProps({ title: sendTranslations.title })
  const router = useRouter()
  const pathname = usePathname()
  const nextPage = pathname + "/2"
  useEffect(() => {
    router.prefetch(nextPage)
  }, [nextPage, router])

  // Input form and logic
  const { signer } = useSessionContext()
  const from = signer?.EVM.address
  const searchParams = useSearchParams()
  const { toAddress } = useFormSnapshot()
  const toParam = searchParams.get("to") ?? undefined
  const [addressLike, setAddressLike] = useState<string>(
    toParam ?? toAddress ?? "",
  )

  const checkAddress = async (addressLike: string) => {
    if (isValidAddress(addressLike)) {
      return { isValid: true, address: addressLike }
    } else {
      const _address = await getENSAddress(addressLike)
      return { isValid: !!_address, address: _address, ens: addressLike }
    }
  }

  const { data: addressState, isLoading: isLoadingValidation } = useSWR(
    addressLike && [addressLike, "checkAddress"],
    ([addressLike]: string) => checkAddress(addressLike),
  )

  // onNext Logic
  const [isInvalidAlert, setIsInvalidAlert] = useState(false)

  const onNext = () => {
    if (addressState?.isValid) {
      setToEns(addressState.ens)
      setToAddress(addressState.address)
      router.push(nextPage)
    } else {
      setIsInvalidAlert(true)
    }
  }
  const gotoQR = useRouteTransition(`/${locale}/qr`)

  useLayoutMainButton({
    label: sendTranslations.next,
    onNext: onNext,
    disabled: !addressState?.isValid || addressLike === undefined,
  })

  // Recent History data fetching
  const { isLoading: isLoadingLedger, recentTransfers } = useLedger(
    from,
    config.lifiConfig.chainIds,
  )

  const { data: historyItems, isLoading: isLoadingHistoryItems } =
    useSWRImmutable(recentTransfers, (transfers) => {
      return Promise.all(
        transfers.map(async (item) => ({
          address: item.to,
          ens: await getAddressENSName(item.to),
        })),
      )
    })

  return (
    <div
      className="flex flex-col gap-3"
      style={{ height: "calc(100% - 100px)" }}
    >
      <Input
        type="input"
        label={sendTranslations.from}
        value={from ?? sendTranslations.loading}
      />
      <Input
        type="input"
        label={sendTranslations.to}
        value={addressLike ?? ""}
        placeholder={sendTranslations.toPlaceholder}
        isValid={addressState?.isValid}
        isLoadingValidation={isLoadingValidation}
        onChange={(event) => setAddressLike(event.target.value)}
        defaultIconButton={
          <MdOutlineQrCodeScanner size={25} onClick={gotoQR} />
        }
      />
      {isInvalidAlert && (
        <div className="text-red-600">{sendTranslations.invalidAddress}</div>
      )}

      <div className="-mb-4 mt-5 font-semibold">{sendTranslations.recent}</div>
      <div className="overflow-auto">
        <Fallback showLoading={isLoadingLedger || isLoadingHistoryItems}>
          {historyItems && (
            <RecentHistory historyList={historyItems} setTo={setAddressLike} />
          )}
        </Fallback>
      </div>
    </div>
  )
}
