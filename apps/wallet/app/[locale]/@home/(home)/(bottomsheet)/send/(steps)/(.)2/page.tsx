"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo } from "react"

import { useTranslation } from "translations"

import { useAmount, useHydrateTokenId, useTokenId } from "../../hooks/form"
import { useLayoutMainButton } from "../../hooks/layoutMainButton"
import {
  useAmountLimits,
  useGasCosts,
  useIsTransactionValid,
  useSelectedTokens,
} from "../../hooks/transaction"
import { TokenInput } from "@/components/Form/Input/TokenInput"
import { Fallback } from "@/components/Snippet/Fallback"
import { config } from "@/config"
import {
  useBottomSheetLayout,
  useBottomSheetOnBack,
} from "@/hooks/useBottomSheetLayout"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { TokenIdentifier } from "@/tokens/types"

export default function Page() {
  const { translations } = useTranslation()
  const sendTranslations = translations.send

  useBottomSheetLayout({ title: sendTranslations.titleAmount })
  const router = useRouter()
  const nextPage = "3"

  useEffect(() => {
    router.prefetch(nextPage)
  }, [nextPage, router])

  useBottomSheetOnBack(router.back)

  const [amount, setAmount] = useAmount()
  const [, setTokenId] = useTokenId()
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
      !selectedToken?.isEqual(t) && setAmount(undefined)
    },
    [setTokenId, setAmount, selectedToken],
  )

  const { signer } = useSessionContext()
  const from = signer?.EVM.address
  const {
    tokens,
    balances,
    isLoading: isTokenBalancesLoading,
  } = useTokenBalances(config, from)

  const defaultToken = useMemo(() => balances?.byUsdValue[0], [balances])
  const balancesByChain = balances?.byChain

  useHydrateTokenId(defaultToken)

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
