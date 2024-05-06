import { range } from "lodash"
import Image from "next/image"
import React, {
  ComponentPropsWithoutRef,
  ReactNode,
  useCallback,
  useMemo,
  useState,
} from "react"

import { getChainName, isAmountSafe, parseAmount } from "ethers-utils"
import logger, { es6Name } from "logger"
import { useTranslation } from "translations"

import ArrowDownIcon from "../../Icons/arrow-down.svg"
import DeleteIcon from "../../Icons/delete.svg"
import QuestionMarkIcon from "../../Icons/questionmark.png"
import SwapIcon from "../../Icons/swap.svg"
import { ChainIcon } from "../../Typo/ChainIcon"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { TokenList } from "@/components/TokenList/TokenList"
import {
  formatTokenValue,
  formatUSDValue,
  formatValue,
} from "@/components/Utils/format"
import { isStrEmpty } from "@/components/Utils/string"
import {
  type BalancesByChain,
  type TokenIdentifier,
  type Tokens,
} from "@/tokens/types"
import { mulWithTokenBalanceUsdPrice } from "@/tokens/utils"

const log = logger.child({ from: es6Name(import.meta.url) })

const numbers = range(1, 10)

const MaxButton = ({
  onClick,
  children,
}: ComponentPropsWithoutRef<"button">) => (
  <button
    className="font-semibold bg-blue-1/30 flex px-2.5 py-1 rounded-full"
    onClick={onClick}
  >
    <span className="text-xs text-blue-1">{children}</span>
  </button>
)

const TokenButton = ({
  onClick,
  children,
}: ComponentPropsWithoutRef<"button">) => (
  <button
    className="font-semibold bg-gray-2 flex gap-2 py-1 px-3 rounded-full"
    onClick={onClick}
  >
    {children}
  </button>
)

type FilterButtonProps = {
  chainId: number
  chainName: string
  selected: boolean
  onClick: (chainId: number) => unknown
}

const FilterButton = ({
  chainId,
  chainName,
  selected,
  onClick,
}: FilterButtonProps) => {
  const onButtonClick = () => onClick(chainId)

  return (
    <div
      className={`rounded-lg ${
        selected ? "gradient-background" : "border border-gray-3 opacity-60"
      }`}
    >
      <button
        className="flex flex-col p-1.5 w-[4.5rem] justify-center items-center gap-1 bg-[#1E1E1E] rounded-lg"
        onClick={onButtonClick}
      >
        <ChainIcon chainId={chainId} chainName={chainName} />
        <h6>{chainName}</h6>
      </button>
    </div>
  )
}

type KeyboardButtonProps = {
  text: number | string | ReactNode
  disabled?: boolean
  onClick: () => unknown
}

const KeyboardButton = ({ text, disabled, onClick }: KeyboardButtonProps) => {
  return (
    <button
      disabled={disabled}
      className={
        "transition ease-in-out " + (disabled ? "opacity-20" : "text-white")
      }
      onClick={onClick}
    >
      {text}
    </button>
  )
}

export type TokenInputProps = {
  inputValue: string | undefined
  onChange: (value: string | undefined) => void
  tokens: Tokens
  balancesByChain: BalancesByChain
  selectedTokenIdentifier: TokenIdentifier | undefined
  selectedTokenMaxAmount: string | undefined
  selectedTokenMinAmount: string | undefined
  selectedTokenError: string | undefined
  onTokenIdentifierChange: (TokenIdentifier: TokenIdentifier) => void
}

export function TokenInput({
  inputValue,
  onChange: _onChange,
  tokens,
  balancesByChain,
  selectedTokenIdentifier,
  selectedTokenMaxAmount,
  selectedTokenMinAmount,
  selectedTokenError,
  onTokenIdentifierChange,
}: TokenInputProps) {
  const { translations } = useTranslation()

  const chains = useMemo(
    () => Array.from(balancesByChain.keys()),
    [balancesByChain],
  )

  const selectedToken = useMemo(
    () => selectedTokenIdentifier && tokens.getBy(selectedTokenIdentifier),
    [selectedTokenIdentifier, tokens],
  )

  const selectedTokenBalance = useMemo(
    () =>
      selectedTokenIdentifier && balancesByChain.getBy(selectedTokenIdentifier),
    [selectedTokenIdentifier, balancesByChain],
  )

  const inputValueInUSD = useMemo(
    () =>
      inputValue && selectedTokenBalance
        ? mulWithTokenBalanceUsdPrice(
            inputValue,
            selectedTokenBalance,
          )?.toString()
        : undefined,
    [inputValue, selectedTokenBalance],
  )

  const [isOpen, setIsOpen] = useState(false)

  const isExceedingSelectedTokenLimits = (inputValue: string) => {
    if (
      selectedTokenMaxAmount === undefined ||
      selectedTokenMinAmount === undefined ||
      inputValue === undefined ||
      !isAmountSafe(inputValue)
    ) {
      return false
    }

    const parsedInputValue = parseAmount(inputValue)
    if (parsedInputValue.isZero()) {
      return false
    }

    return (
      parsedInputValue.gt(parseAmount(selectedTokenMaxAmount)) ||
      parsedInputValue.lt(parseAmount(selectedTokenMinAmount))
    )
  }

  const onChange = (inputValue: string | undefined) => {
    const isEmpty =
      inputValue === undefined || inputValue.length === 0 || inputValue === "0"
    if (isEmpty) {
      _onChange(undefined)
      return
    }
    _onChange(inputValue)
  }

  const handleNumberClick = (number: number) => {
    const newValue =
      inputValue === undefined || inputValue === "0"
        ? number.toString()
        : inputValue + number.toString()
    onChange(newValue)
  }

  const handleZeroClick = () => handleNumberClick(0)

  const handleDotClick = () => {
    if (inputValue === undefined) {
      onChange("0.")
      return
    }
    if (!inputValue.includes(".")) {
      onChange(inputValue + ".")
    }
  }

  const handleDeleteClick = () => {
    if (inputValue === undefined) {
      return
    }
    onChange(inputValue.slice(0, -1))
  }

  const handleMaxClick = () => onChange(selectedTokenMaxAmount)

  const onTokenIdentifierChangeAndClose = useCallback(
    (tokenId: TokenIdentifier) => {
      onTokenIdentifierChange(tokenId)
      onClose()
    },
    [onTokenIdentifierChange],
  )

  const [selectedChainId, setSelectedChainId] = useState<number | undefined>(
    chains[0],
  )
  const tokensOnSelectedChain = useMemo(
    () =>
      selectedChainId !== undefined
        ? Array.from(
            balancesByChain.get(selectedChainId)?.values() ?? [],
          ).flatMap((balance) => {
            const token = tokens.getBy(balance)
            if (token === undefined) {
              return []
            }

            return [
              {
                ...balance,
                ...token,
                chainName: getChainName(balance.chainId),
              },
            ]
          })
        : undefined,
    [balancesByChain, selectedChainId, tokens],
  )

  const onFilter = (chainId: number) => setSelectedChainId(chainId)
  const onClose = () => setIsOpen(false)
  const onOpen = () => setIsOpen(true)
  const onSwap = () => log.info("swap")

  const hasInputValue = inputValue !== undefined && !isStrEmpty(inputValue)
  const decimals = selectedToken?.decimals ?? 18

  const isAppendingNumberExceedingTokenLimits = (number: number) => {
    const inputString = (inputValue ?? "") + number.toString()
    if (isExceedingSelectedTokenLimits(inputString)) {
      return true
    }

    // NOTE: If we add locale dependent decimals, then the delimiter needs to be dynamically updated based on locale
    if (inputString.includes(".")) {
      if (inputString.split(".")[1].length > decimals) {
        return true
      }
    }
    return false
  }

  function getLengthAfterDecimal(str: string) {
    const parts = str.split(".") // replace delimiter "." based on the button if that changes
    if (parts.length < 2) {
      return 0
    }
    return parts[1].length
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="gradient-background rounded-2xl">
        <div className="rounded-2xl flex flex-col gap-4 p-4 bg-black justify-center">
          {/* first row */}
          <div className="grid grid-cols-3 grid-rows-1 gap-4 justify-items-center">
            <div className="col-start-2">
              {/* token button */}
              <TokenButton>
                <div
                  className="flex justify-center items-center gap-1 px-4"
                  onClick={onOpen}
                >
                  <Image
                    className="rounded-full"
                    src={selectedToken?.logoURI ?? QuestionMarkIcon}
                    unoptimized
                    width="25"
                    height="25"
                    alt="token"
                  />{" "}
                  {selectedToken?.name}
                  <Image src={ArrowDownIcon} alt="down" />
                </div>
              </TokenButton>
            </div>
            <div className="col-start-3 justify-self-end">
              {/* max button */}
              {selectedTokenMaxAmount && (
                <MaxButton onClick={handleMaxClick}>
                  {translations.send.max}
                </MaxButton>
              )}
            </div>
          </div>

          {/* second row */}
          <div className="flex flex-col justify-center items-center gap-4 my-8">
            {/* Input */}
            <input
              disabled={true}
              className={
                `bg-transparent border-none focus:outline-none font-semibold caret-blue-1 text-center` +
                (hasInputValue ? " text-gradient-color" : " text-gray-3") +
                (inputValue !== undefined &&
                isExceedingSelectedTokenLimits(inputValue)
                  ? " text-goodwallet-error"
                  : "")
              }
              style={{
                fontSize:
                  inputValue && inputValue.length > 10 ? "20px" : "40px",
              }}
              type="text"
              value={formatValue(inputValue ?? "", {
                precision: decimals,
                minimumFraction: getLengthAfterDecimal(inputValue ?? ""),
                stripIfInteger: false,
              })}
              placeholder="0"
            />

            <div className="">
              {/* swap button */}
              <TokenButton onClick={onSwap}>
                <div className="flex justify-center items-center gap-1">
                  {formatUSDValue(inputValueInUSD ?? "0")}{" "}
                  <Image src={SwapIcon} alt="swap" priority={true} />
                </div>
              </TokenButton>
            </div>
          </div>

          {/* available balance */}

          <div className="flex justify-center">
            {selectedTokenError ? (
              <span className="text-goodwallet-error">
                {selectedTokenError}
              </span>
            ) : (
              <div className="text-sm">
                {selectedToken &&
                  selectedTokenBalance &&
                  formatTokenValue(
                    selectedTokenMaxAmount ?? selectedTokenBalance.amount,
                    selectedToken.symbol,
                  )}

                <span className="text-gray-3">
                  &nbsp;{translations.send.availableFunds}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 grid-rows-4 gap-1 text-3xl flex-1">
        {numbers.map((number) => (
          <KeyboardButton
            key={number}
            text={number}
            onClick={() => handleNumberClick(number)}
            disabled={isAppendingNumberExceedingTokenLimits(number)}
          />
        ))}
        <KeyboardButton
          text="."
          onClick={handleDotClick}
          disabled={inputValue !== undefined && inputValue.includes(".")}
        />
        <KeyboardButton
          text="0"
          onClick={handleZeroClick}
          disabled={isAppendingNumberExceedingTokenLimits(0)}
        />
        <div className="flex justify-center items-center">
          <KeyboardButton
            text={<Image src={DeleteIcon} alt="Delete" />}
            onClick={handleDeleteClick}
            disabled={inputValue === undefined}
          />
        </div>
      </div>

      <BottomSlider isOpen={isOpen} setIsOpen={setIsOpen}>
        <div className="flex flex-col gap-6 h-screen">
          <div className="flex gap-3 overflow-x-scroll justify-center items-center">
            {chains.map((chainId) => (
              <FilterButton
                chainId={chainId}
                chainName={getChainName(chainId)}
                key={chainId}
                onClick={onFilter}
                selected={chainId === selectedChainId}
              />
            ))}
          </div>
          <TokenList
            tokenList={tokensOnSelectedChain}
            selectedTokenIdentifier={selectedTokenIdentifier}
            onTokenIdentifierChange={onTokenIdentifierChangeAndClose}
            hasDivider={true}
            useAlt={true}
          />
        </div>
      </BottomSlider>
    </div>
  )
}
