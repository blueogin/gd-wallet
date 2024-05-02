"use client"

import Image from "next/image"
import React, { ComponentProps } from "react"

import ReceiveIcon from "./arrow-down-alt.svg"
import SendIcon from "./arrow-up-alt.svg"
import ClaimIcon from "./claim.svg"
import SwapIcon from "./exchange.svg"

export type RoundButtonProps = {
  onClick?: () => void
  buttonType: RoundButtonType
  disabled?: boolean
  text?: string
}

export const enum RoundButtonType {
  Send,
  Receive,
  Swap,
  GoodDollar,
}

interface ButtonStyles {
  icon?: ComponentProps<typeof Image>["src"]
}

const sendStyle: ButtonStyles = {
  icon: SendIcon,
}

const receiveStyle: ButtonStyles = {
  icon: ReceiveIcon,
}

const swapStyle: ButtonStyles = {
  icon: SwapIcon,
}

const goodDollarStyle: ButtonStyles = {
  icon: ClaimIcon,
}

const buttonStyles: Record<RoundButtonType, ButtonStyles> = {
  [RoundButtonType.Send]: sendStyle,
  [RoundButtonType.Receive]: receiveStyle,
  [RoundButtonType.Swap]: swapStyle,
  [RoundButtonType.GoodDollar]: goodDollarStyle,
}

export const RoundButton = ({
  buttonType,
  onClick,
  disabled,
  text,
}: RoundButtonProps) => {
  const style = buttonStyles[buttonType]

  return (
    <div
      className={`flex flex-col items-center gap-2 ${disabled && "disabled"}`}
    >
      <div className="rounded-full bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px">
        <div
          className="flex p-4 rounded-full justify-center bg-black"
          onClick={onClick}
        >
          <div className={`flex flex-col justify-center items-center `}>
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
        </div>
      </div>
      <div>
        <h6 className="text-white text-sm leading-4">{text}</h6>
      </div>
    </div>
  )
}
