"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo } from "react"

import { useTranslation } from "translations"

import { TokenInput } from "./components/TokenInput"
import { setAmount, setTokenId, useFormSnapshot } from "./hooks/form"
import { useLayoutMainButton } from "./hooks/layoutMainButton"
import {
  useAmountLimits,
  useGasCosts,
  useIsTransactionValid,
  useSelectedTokens,
} from "./hooks/transaction"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { Fallback } from "@/components/Snippet/Fallback"
import { config } from "@/config"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { TokenIdentifier } from "@/tokens/types"

export default function SendStep2View() {
  const { translations } = useTranslation()
  const sendTranslations = translations.send

  const router = useRouter()
  setBottomSheetProps({
    title: sendTranslations.titleAmount,
    onBack: router.back,
  })

  const nextPage = "3"

  useEffect(() => {
    router.prefetch(nextPage)
  }, [nextPage, router])

  const { amount, tokenId } = useFormSnapshot()
  const { minAmount, maxAmount } = useAmountLimits() ?? {}
  const { isOutOfGas } = useGasCosts() ?? {}
  const { selectedToken, selectedNativeToken } = useSelectedTokens() ?? {}

  const isTransactionValid = useIsTransactionValid()

  useLayoutMainButton({
    label: sendTranslations.next,
    onNext: useRouteTransition(nextPage),
    disabled: !isTransactionValid,
  })

  const onTokenIdentifierChange = useCallback(
    (t: TokenIdentifier) => {
      setTokenId(t)
      if (!selectedToken?.isEqual(t)) {
        setAmount(undefined)
      }
    },
    [selectedToken],
  )

  const { signer } = useSessionContext()
  const from = signer?.EVM.address
  const {
    tokens,
    balances,
    isLoading: isTokenBalancesLoading,
  } = useTokenBalances(config, from)

  const defaultToken = useMemo(() => balances?.byUsdValue[0], [balances])
  if (!tokenId) {
    setTokenId(defaultToken)
  }
  const balancesByChain = balances?.byChain

  if (isTokenBalancesLoading) {
    return <Fallback showLoading={true} />
  }

  if (!tokens || !balancesByChain) {
    return <Fallback showText={sendTranslations.noTokens} />
  }

  return (
    <TokenInput
      tokens={tokens}
      balancesByChain={balancesByChain}
      inputValue={amount}
      onChange={setAmount}
      selectedTokenIdentifier={selectedToken}
      selectedTokenMinAmount={minAmount}
      selectedTokenMaxAmount={maxAmount}
      selectedTokenError={
        isOutOfGas
          ? `${sendTranslations.insufficientResourcesForGas(selectedNativeToken?.symbol ?? "")}`
          : undefined
      }
      onTokenIdentifierChange={onTokenIdentifierChange}
    />
  )
}
