"use client"

import Image from "next/image"
import { useCallback, useMemo, useState } from "react"

import { CELO_ADDRESS, ZERO_ADDRESS } from "ethers-utils"
import { useTranslation } from "translations"

import { ActivityHistoryItem } from "./ActivityHistoryItem"
import { SliderItem } from "./ActivityHistorySliderItem"
import { ChainSelectorSliderRow } from "./ChainSelectorSliderRow"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { AVAILABLE_CHAINS_IDS, getChainName } from "@/chain/chains"
import { ArrowDown } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { useLedger } from "@/hooks/useLedger"
import { Tx, TxDirection } from "@/hooks/useLedger/types"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"

export const ActivityHistory = () => {
  const [selectedChainId, setSelectedChainId] = useState<number | null>(null)
  const { translations } = useTranslation()
  const { captureEvent } = useAnalytics()

  const { addresses } = useSessionContext()
  const [isOpen, setIsOpen] = useState(false)
  const [isChainSelectorOpen, setIsChainSelectorOpen] = useState(false)
  const [item, setItem] = useState<ActivityHistoryItem>()

  const { multiChainLedger, isLoading } = useLedger(
    addresses,
    AVAILABLE_CHAINS_IDS,
  )

  const { tokens, prices } = useTokenBalances()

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
    (chainId: number | null) => {
      setSelectedChainId(chainId)
      captureEvent({
        type: AnalyticsEventTypes.ActivityHistoryFilter,
        chainId: chainId ?? 0,
      })
      setIsChainSelectorOpen(false)
    },
    [captureEvent, setSelectedChainId],
  )

  const mapTxListToActivityHistoryItemList = useCallback(
    (txList: Tx[]): ActivityHistoryItem[] => {
      return txList
        .map((tx) => {
          if (
            tx.chainId === CELO_CHAIN_ID &&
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
            label:
              tx.method ??
              (tx.txDirection === TxDirection.INCOMING ? "Received" : "Sent"),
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
            showChainName: selectedChainId === null,
          }
        })
    },
    [tokens, prices, selectedChainId],
  )

  const normalizedTransactions = useMemo(() => {
    return mapTxListToActivityHistoryItemList(multiChainLedger)
  }, [multiChainLedger, mapTxListToActivityHistoryItemList])

  const normalizedTransactionFilteredBySelectedChain = useMemo(() => {
    return normalizedTransactions
      .filter((e) => selectedChainId === null || selectedChainId === e.chainId)
      .splice(0, 50)
  }, [normalizedTransactions, selectedChainId])

  const activeChains = useMemo(() => {
    //Undefined is used to represent all chains
    return [
      null,
      ...AVAILABLE_CHAINS_IDS.filter((chainId) =>
        normalizedTransactions.some((e) => e.chainId === chainId),
      ),
    ]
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
              <ChainIcon chainId={selectedChainId} />
              <span className="font-semibold">
                {selectedChainId === null
                  ? translations.home.allTokens
                  : getChainName(selectedChainId)}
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
          {activeChains.map((chainId) => (
            <ChainSelectorSliderRow
              key={chainId ?? 0}
              chainId={chainId}
              onClick={() => onSelectChain(chainId)}
              selected={chainId === selectedChainId}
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
