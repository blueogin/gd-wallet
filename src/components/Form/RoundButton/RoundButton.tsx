"use client"

import Image from "next/image"
import React, { ComponentProps } from "react"
import { BsLink45Deg, BsPlusCircle } from "react-icons/bs"

import { Swap as SwapIcon } from "../../Icons"
import ReceiveIcon from "./arrow-down-alt.svg"
import SendIcon from "./arrow-up-alt.svg"
import FundIcon from "./cash.svg"
import ClaimIcon from "./claim.svg"
import WalletConnectIcon from "./wallet-connect.svg"

export type RoundButtonProps = {
  onClick?: () => void
  buttonType: RoundButtonType
  text?: string
  fill?: boolean
}

export const enum RoundButtonType {
  Fund,
  Send,
  Receive,
  GoodDollar,
  Swap,
  WalletConnect,
}

interface ButtonStyles {
  icon?: ComponentProps<typeof Image>["src"]
}

const fundStyle: ButtonStyles = {
  icon: FundIcon,
}

const sendStyle: ButtonStyles = {
  icon: SendIcon,
}

const receiveStyle: ButtonStyles = {
  icon: ReceiveIcon,
}

const goodDollarStyle: ButtonStyles = {
  icon: ClaimIcon,
}

const swapStyle: ButtonStyles = {
  icon: SwapIcon,
}

const walletConnectStyle: ButtonStyles = {
  icon: WalletConnectIcon,
}

const buttonStyles: Record<RoundButtonType, ButtonStyles> = {
  [RoundButtonType.Fund]: fundStyle,
  [RoundButtonType.Send]: sendStyle,
  [RoundButtonType.Receive]: receiveStyle,
  [RoundButtonType.GoodDollar]: goodDollarStyle,
  [RoundButtonType.Swap]: swapStyle,
  [RoundButtonType.WalletConnect]: walletConnectStyle,
}

export const RoundButton = ({
  buttonType,
  onClick,
  text,
  fill = false,
}: RoundButtonProps) => {
  const style = buttonStyles[buttonType]

  return (
    <div className={"flex flex-col items-center gap-2 max-w-[60px]"}>
      <div
        className={`rounded-full bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px`}
      >
        <div
          className={`flex p-4 rounded-full justify-center bg-black relative cursor-pointer`}
          onClick={onClick}
        >
          <div className={`justify-center items-center `}>
            <div>
              {style?.icon && (
                <Image
                  className="rounded"
                  src={style?.icon}
                  height="25"
                  width="25"
                  alt=""
                />
              )}
            </div>
          </div>

          {fill && buttonType === RoundButtonType.WalletConnect ? (
            <BsLink45Deg
              className="absolute bottom-0 right-0 text-white bg-[#1884FF] rounded"
              stroke="white"
              strokeWidth={3}
              size={20}
              style={{
                borderRadius: "50%",
                padding: "3px",
              }}
            />
          ) : null}
          {fill && buttonType === RoundButtonType.GoodDollar ? (
            <BsPlusCircle
              className="absolute bottom-0 right-0 text-white bg-[#1884FF] rounded"
              stroke="white"
              strokeWidth={2}
              size={20}
              style={{
                borderRadius: "50%",
                padding: "3px",
              }}
            />
          ) : null}
        </div>
      </div>
      <h6 className="text-white text-[11px] leading-4 text-center">{text}</h6>
    </div>
  )
}
