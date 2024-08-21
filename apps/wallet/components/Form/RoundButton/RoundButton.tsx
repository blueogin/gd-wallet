"use client"

import Image from "next/image"
import React, { ComponentProps } from "react"

import { Swap as SwapIcon } from "../../Icons"
import ReceiveIcon from "./arrow-down-alt.svg"
import SendIcon from "./arrow-up-alt.svg"
import ClaimIcon from "./claim.svg"

export type RoundButtonProps = {
  onClick?: () => void
  buttonType: RoundButtonType
  text?: string
  pulsate?: boolean
}

export const enum RoundButtonType {
  Send,
  Receive,
  GoodDollar,
  Swap,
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

const goodDollarStyle: ButtonStyles = {
  icon: ClaimIcon,
}

const swapStyle: ButtonStyles = {
  icon: SwapIcon,
}

const buttonStyles: Record<RoundButtonType, ButtonStyles> = {
  [RoundButtonType.Send]: sendStyle,
  [RoundButtonType.Receive]: receiveStyle,
  [RoundButtonType.GoodDollar]: goodDollarStyle,
  [RoundButtonType.Swap]: swapStyle,
}

export const RoundButton = ({
  buttonType,
  onClick,
  text,
  pulsate = false,
}: RoundButtonProps) => {
  const style = buttonStyles[buttonType]

  return (
    <div className={"flex flex-col items-center gap-2"}>
      <div
        className={`rounded-full bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px ${pulsate && "animate-pulse"}`}
      >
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
