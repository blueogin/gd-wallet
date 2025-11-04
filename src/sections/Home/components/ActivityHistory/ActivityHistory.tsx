"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSnapshot } from "valtio"

import { CELO_ADDRESS, ZERO_ADDRESS } from "ethers-utils"
import { useTranslation } from "translations"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"
import {
  CELO_CHAIN_ID,
  SOLANA_CHAIN_ID,
  SOLANA_DEVNET_CHAIN_ID,
} from "@/chain/chain-ids"
import {
  AVAILABLE_CHAINS,
  AVAILABLE_CHAINS_IDS,
  getChainName,
} from "@/chain/chains"
import { ArrowDown } from "@/components/Icons"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { type Tx, TxDirection } from "@/hooks/useLedger/types"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useSessionContext } from "@/login"
import slide3 from "@/sections/Login/slider-icons/slide3.svg"
import { activityHistoryStore } from "@/stores/transactionHistoryStore"
import Typography from "@/ui/typography/Typography"

import { ActivityHistoryItem } from "./ActivityHistoryItem"
import { SliderItem } from "./ActivityHistorySliderItem"
import { ChainSelectorSliderRow } from "./ChainSelectorSliderRow"

const unsupportedChains: Readonly<number[]> = [
  SOLANA_CHAIN_ID,
  SOLANA_DEVNET_CHAIN_ID,
] as const

export const ActivityHistory = () => {
  const [selectedChainId, setSelectedChainId] = useState<number | null>(null)
  const { translations } = useTranslation()
  const { captureEvent } = useAnalytics()

  const { addresses } = useSessionContext()
  const [isOpen, setIsOpen] = useState(false)
  const [isChainSelectorOpen, setIsChainSelectorOpen] = useState(false)
  const [item, setItem] = useState<ActivityHistoryItem>()
  const { isLoading, refreshHistory } = useSnapshot(activityHistoryStore)
  const perChain = useSnapshot(activityHistoryStore).perChain
  const { tokens, prices } = useTokenBalances()

  useEffect(() => {
    if (addresses) {
      refreshHistory(addresses)
    }
  }, [addresses, refreshHistory])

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
            symbol: token?.symbol ?? "",
            amount: tx.amount,
            tokenAddress: tx.tokenAddress,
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
    return Array.from(perChain.values())
      .flatMap((transactionsPerChain) =>
        mapTxListToActivityHistoryItemList(transactionsPerChain),
      )
      .sort((a, b) => b.timeStamp.getTime() - a.timeStamp.getTime())
  }, [perChain, mapTxListToActivityHistoryItemList])

  const normalizedTransactionFilteredBySelectedChain = useMemo(() => {
    return normalizedTransactions
      .filter((e) => selectedChainId === null || selectedChainId === e.chainId)
      .splice(0, 50)
  }, [normalizedTransactions, selectedChainId])

  const activeChains = useMemo(() => {
    //Undefined is used to represent all chains
    return [
      null,
      ...AVAILABLE_CHAINS_IDS.filter(
        (chainId) =>
          unsupportedChains.includes(chainId) ||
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
            renderingAllTokens={selectedChainId == null}
          />
        ))}
      </div>
    )
  }

  // Temporary solution for unsupported chains while waiting for Alchemy and Tatum to support Solana
  const [scanTextExternal, scanLinkExternal] = useMemo(() => {
    if (
      selectedChainId &&
      addresses &&
      unsupportedChains.includes(selectedChainId)
    ) {
      const chain = AVAILABLE_CHAINS.get(selectedChainId)
      switch (chain?.family) {
        case "SOLANA":
          return [
            "solscan.io",
            `https://solscan.io/account/${addresses.get(chain.family)}`,
          ]
        case "SOLANA_DEVNET":
          return [
            "explorer.solana.com (DEVNET)",
            `https://explorer.solana.com/address/${addresses.get(chain.family)}?cluster=devnet`,
          ]
      }
    }
    return [null, null]
  }, [addresses, selectedChainId])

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

      {isLoading &&
      normalizedTransactionFilteredBySelectedChain.length === 0 ? (
        <div style={{ marginTop: "20%" }}>
          <LoadingSpinner />
        </div>
      ) : normalizedTransactionFilteredBySelectedChain.length > 0 ? (
        <ActivityList />
      ) : scanLinkExternal && scanTextExternal ? (
        <div className="text-center py-4 text-white">
          <div className="mb-2">{translations.home.comingSoon}</div>
          <Link
            prefetch={false}
            href={scanLinkExternal}
            target="_blank"
            className="text-white underline font-bold"
          >
            {scanTextExternal}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 mt-[5%] filter grayscale">
          <Image src={slide3} alt={translations.home.noActivity.title} />
          <Typography align="center" style="20-600" color="--color-dark-grey">
            {translations.home.noActivity.title}
          </Typography>
          <Typography align="center" style="14-400" color="--color-dark-grey">
            {translations.home.noActivity.description}
          </Typography>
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
