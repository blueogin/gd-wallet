"use client"

import Image from "next/image"
import { useCallback, useMemo, useState } from "react"

import { ALL, CELO, CELO_ADDRESS, MAINNETS, ZERO_ADDRESS } from "ethers-utils"
import { useTranslation } from "translations"

import { ActivityHistoryItem } from "./ActivityHistoryItem"
import { SliderItem } from "./ActivityHistorySliderItem"
import { ChainSelectorSliderRow } from "./ChainSelectorSliderRow"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { ArrowDown } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { config } from "@/config"
import { useLedger } from "@/hooks/useLedger"
import { Tx, TxDirection } from "@/hooks/useLedger/types"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import { Chain } from "@/utils/chain"
import { getAvailableChains } from "@/utils/getAvailableChains"
import { getDefaultChain } from "@/utils/getDefaultChain"

const chainIds = config.includeTestnetTokens ? ALL : MAINNETS
const availableChains = getAvailableChains(chainIds)

export const ActivityHistory = () => {
  const [selectedChain, setSelectedChain] = useState<Chain>(getDefaultChain)

  const { translations } = useTranslation()
  const { captureEvent } = useAnalytics()

  const { signer } = useSessionContext()
  const evmAddress = signer?.EVM.address
  const [isOpen, setIsOpen] = useState(false)
  const [isChainSelectorOpen, setIsChainSelectorOpen] = useState(false)
  const [item, setItem] = useState<ActivityHistoryItem>()

  const { multiChainLedger, isLoading } = useLedger(evmAddress, chainIds)

  const { tokens, prices } = useTokenBalances(config, evmAddress)

  const onExpandItem = useCallback(
    (item: ActivityHistoryItem) => () => {
      setItem(item)
      captureEvent({
        type: AnalyticsEventTypes.ActivityHistoryExpand,
        txHash: item.txHash,
      })
      setIsOpen(true)
    },
    [captureEvent],
  )

  const onSelectChain = useCallback(
    (chain: Chain) => {
      setSelectedChain(chain)
      captureEvent({
        type: AnalyticsEventTypes.ActivityHistoryFilter,
        chainId: chain.chainId,
      })
      setIsChainSelectorOpen(false)
    },
    [captureEvent, setSelectedChain],
  )

  const mapTxListToActivityHistoryItemList = (
    txList: Tx[],
  ): ActivityHistoryItem[] =>
    txList
      .map((tx) => {
        if (
          tx.chainId === CELO &&
          tx.tokenAddress.toLowerCase() === CELO_ADDRESS.toLowerCase()
        ) {
          return {
            ...tx,
            tokenAddress: ZERO_ADDRESS,
          }
        }
        return tx
      })
      .filter(
        (tx) =>
          tokens?.getBy({
            chainId: tx.chainId,
            address: tx.tokenAddress,
          }) !== undefined,
      )
      .map((tx) => {
        const token = tokens?.getBy({
          chainId: tx.chainId,
          address: tx.tokenAddress,
        })
        return {
          chainId: tx.chainId,
          logoURI: token?.logoURI,
          symbol: token?.symbol ?? "",
          amount: tx.amount,
          direction: tx.txDirection,
          timeStamp: new Date(tx.timestamp * 1000),
          label: tx.method,
          name: token?.name ?? "",
          from: tx.from,
          to: tx.to,
          gas: tx.gas,
          txHash: tx.hash,
          nativeToken: tokens?.getNativeBy({ chainId: tx.chainId }),
          priceNative: prices?.getNativeBy({ chainId: tx.chainId }),
          priceToken: prices?.getBy({
            chainId: tx.chainId,
            address: tx.tokenAddress,
          }),
          incoming: tx.txDirection === TxDirection.INCOMING,
          showChainName: selectedChain.chainId === 0,
        }
      })

  const normalizedTransactions = useMemo(() => {
    return mapTxListToActivityHistoryItemList(multiChainLedger)
  }, [multiChainLedger])

  const normalizedTransactionFilteredBySelectedChain = useMemo(() => {
    return normalizedTransactions
      .filter(
        (e) =>
          selectedChain.chainId === e.chainId || selectedChain.chainId === 0,
      )
      .splice(0, 50)
  }, [normalizedTransactions, selectedChain])

  const activeChains = useMemo(() => {
    return availableChains.filter(
      (chain) =>
        normalizedTransactions?.some((e) => e.chainId === chain.chainId) ||
        chain.chainId === 0,
    )
  }, [normalizedTransactions])

  const ActivityList = () => {
    return (
      <div className="bg-black">
        {normalizedTransactionFilteredBySelectedChain.map((item, index) => (
          <ActivityHistoryItem
            key={index}
            historyItem={item}
            onClick={onExpandItem(item)}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="h-full">
      <div className="flex p-2">
        <div className="flex rounded-full bg-gradient-to-r from-goodwallet-gradient-from to-goodwallet-gradient-to p-px">
          <button
            className="flex rounded-full bg-black px-1 py-1 h-[32px] "
            onClick={() => setIsChainSelectorOpen(true)}
          >
            <div className="flex justify-center items-center gap-1 px-2">
              <ChainIcon chainId={selectedChain.chainId} />
              <span className="font-semibold">
                {selectedChain.chainId === 0
                  ? translations.home.allTokens
                  : selectedChain.chainName}
              </span>
              <Image src={ArrowDown} alt="down" />
            </div>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ marginTop: "20%" }}>
          <LoadingSpinner />
        </div>
      ) : multiChainLedger?.length > 0 ? (
        <ActivityList />
      ) : (
        <div className="text-white text-center">
          {translations.home.noActivity}
        </div>
      )}

      <BottomSlider
        isOpen={isChainSelectorOpen}
        setIsOpen={setIsChainSelectorOpen}
      >
        <div className="divide-y divide-gray-2 px-1">
          {activeChains.map((chain) => (
            <ChainSelectorSliderRow
              key={chain.chainId}
              chain={chain}
              onClick={() => onSelectChain(chain)}
              selected={chain.chainId === selectedChain.chainId}
            />
          ))}
        </div>
      </BottomSlider>

      <BottomSlider isOpen={isOpen} setIsOpen={setIsOpen}>
        {item && <SliderItem {...item} />}
      </BottomSlider>
    </div>
  )
}
