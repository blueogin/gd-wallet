import Link from "next/link"
import { useCallback } from "react"
import { MdClose, MdSettings } from "react-icons/md"

import { useTranslation } from "translations"

import { postMessageToReactNative } from "../../../utils/messageReactNative"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { Logo } from "@/components/Typo/Logo"
import { formatTokenValue, formatUSDValue } from "@/components/Utils/format"
import { isDeltaMobile } from "@/utils/getClientEnvironment"

interface MenuProps {
  hasScrolledPast: boolean
  balanceETH?: string
  balanceUSD?: string
}
const MenuBeforeScroll: React.FC<{
  returnToDelta: () => void
}> = ({ returnToDelta }) => {
  const { locale } = useTranslation()
  return (
    <div className="flex justify-between items-center h-[72px] px-4">
      <Link href={`/${locale}/options`} scroll={false}>
        <MdSettings size={25} />
      </Link>
      <Logo className="items-center justify-center pt-[3px] m-auto" />
      <div className="w-[25px]">
        {isDeltaMobile() ? <MdClose size={25} onClick={returnToDelta} /> : null}
      </div>
    </div>
  )
}

const MenuAfterScroll: React.FC<MenuProps & { returnToDelta: () => void }> = ({
  balanceETH,
  balanceUSD,
  returnToDelta,
}) => {
  const { locale } = useTranslation()

  return (
    <div className="fixed w-full top-0 z-9 bg-black">
      <div className="flex justify-between items-center h-[72px] px-4">
        <Link href={`/${locale}/options`} scroll={false}>
          <MdSettings size={25} />
        </Link>
        <div className="flex flex-col flex-center font-bold m-auto">
          <div className="text-gradient-color text-base">
            {balanceETH && formatTokenValue(balanceETH)}{" "}
            <span className="text-xs">ETH</span>
          </div>
          <div className="text-xs">
            {balanceUSD && formatUSDValue(balanceUSD)}
          </div>
        </div>
        <div className="w-[25px]">
          {isDeltaMobile() ? (
            <MdClose size={25} onClick={returnToDelta} />
          ) : null}
        </div>
      </div>
    </div>
  )
}

export const Menu: React.FC<MenuProps> = (props) => {
  const { captureEvent } = useAnalytics()

  const returnToDelta = useCallback(() => {
    captureEvent({ type: AnalyticsEventTypes.ReturnToDelta })
    postMessageToReactNative({ type: "EXIT_GOODWALLET_APP" })
  }, [captureEvent])

  return (
    <>
      {props.hasScrolledPast ? (
        <MenuAfterScroll {...props} returnToDelta={returnToDelta} />
      ) : (
        <MenuBeforeScroll returnToDelta={returnToDelta} />
      )}
    </>
  )
}
