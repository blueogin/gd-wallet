import Link from "next/link"
import { useCallback } from "react"
import { BsGearFill, BsXLg } from "react-icons/bs"

import { useTranslation } from "translations"

import { postMessageToReactNative } from "../../../utils/messageReactNative"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { Logo } from "@/components/Typo/Logo"
import { isDeltaMobile } from "@/utils/getClientEnvironment"

type Props = {
  returnToDelta: () => void
}

const MenuBeforeScroll: React.FC<Props> = ({ returnToDelta }: Props) => {
  const { locale } = useTranslation()
  return (
    <div className="flex justify-between items-center h-[72px] px-4">
      <Link href={`/${locale}/options`} scroll={false} prefetch={false}>
        <BsGearFill size={25} />
      </Link>
      <Logo className="items-center justify-center pt-[3px] m-auto" />
      <div className="w-[25px]">
        {isDeltaMobile() ? <BsXLg size={25} onClick={returnToDelta} /> : null}
      </div>
    </div>
  )
}

export const Menu: React.FC = () => {
  const { captureEvent } = useAnalytics()

  const returnToDelta = useCallback(() => {
    captureEvent({ type: AnalyticsEventTypes.ReturnToDelta })
    postMessageToReactNative({ type: "EXIT_GOODWALLET_APP" })
  }, [captureEvent])

  return <MenuBeforeScroll returnToDelta={returnToDelta} />
}
