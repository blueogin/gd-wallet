"use client"

import Image from "next/image"
import { ComponentPropsWithoutRef, FC } from "react"
import { onlyText } from "react-children-utilities"

import CheckIcon from "../../Icons/check.svg"
import CopyIcon from "../../Icons/copy.svg"
import CopyIconBW from "../../Icons/copybw.svg"
import InfoIcon from "../../Icons/info.svg"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"

export type IconButtonProps = PrimaryButtonProps & {
  width?: number
  height?: number
  hint?: string
  icon?: React.ComponentProps<typeof Image>["src"]
}

export type InfoButtonProps = Omit<IconButtonProps, "children" | "icon">

export type ToolbarButtonProps = Omit<IconButtonProps, "className" | "hint">

export type CopyButtonProps = Pick<IconButtonProps, "onClick" | "disabled">

export type PrimaryButtonProps = ComponentPropsWithoutRef<"button"> & {
  btnClassName?: string
  btnInnerClassName?: string
  loading?: boolean
}

export type SecondaryButtonProps = {
  loading?: boolean
  disabled?: boolean
  onClick?: () => void
  children?: React.ReactNode
}

export const PrimaryButton: FC<PrimaryButtonProps> = ({
  children,
  className,
  btnClassName,
  btnInnerClassName,
  loading,
  ...props
}) => {
  const isGreyedOut = props.disabled && !loading
  const buttonDisabled = props.disabled || loading
  return (
    <div
      className={
        (className ??
          "transition ease-in-out duration-[400ms] flex rounded-full p-px bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to") +
        (isGreyedOut ? " grayscale" : "") +
        (props.disabled ? " opacity-40" : "") +
        (loading ? " animate-pulse" : "")
      }
    >
      <button
        {...props}
        disabled={buttonDisabled}
        className={
          btnClassName ?? "rounded-full px-6 w-full bg-dark-1 h-[50px]"
        }
      >
        <div
          className={
            btnInnerClassName ??
            "p-2 grid grid-cols-[1fr_auto_1fr] justify-items-end items-center"
          }
        >
          {loading && (
            <div
              className={`transition ease-in-out duration-[400ms] px-3 ${
                loading ? "opacity-1" : "opacity-0"
              }`}
            >
              <LoadingSpinner size={32} />
            </div>
          )}
          <div
            className={
              "transition ease-in-out duration-[400ms] col-start-2 font-medium text-white leading-loose flex items-center" +
              (loading ? " opacity-40" : "")
            }
          >
            {children}
          </div>
        </div>
      </button>
    </div>
  )
}

export const SecondaryButton: FC<SecondaryButtonProps> = ({
  loading,
  disabled,
  onClick,
  children,
}) => {
  const buttonDisabled = disabled || loading
  const buttonClass = disabled
    ? "bg-gray-5 text-black"
    : loading
      ? "bg-gray-5 text-black animate-pulse"
      : "bg-gradient-to-l from-goodwallet-gradient-from to-goodwallet-gradient-to text-white"

  return (
    <button
      disabled={buttonDisabled}
      className={`w-full h-[51px] py-2 px-4 rounded-full font-extrabold ${buttonClass}`}
      onClick={onClick}
    >
      {loading ? <LoadingSpinner size={32} /> : children}
    </button>
  )
}

export const TextButton: FC<SecondaryButtonProps> = ({
  disabled,
  onClick,
  children,
}) => {
  const buttonDisabled = disabled
  const buttonClass = disabled
    ? "bg-gray-5 text-black"
    : "bg-[#1784ff] text-white"

  return (
    <div className="flex">
      <button
        disabled={buttonDisabled}
        className={`items-center self-stretch justify-center px-4 py-2 rounded-full font-semibold ${buttonClass}`}
        onClick={onClick}
      >
        {children}
      </button>
    </div>
  )
}

export const IconButton: FC<IconButtonProps> = ({
  width,
  height,
  icon,
  hint,
  children,
  ...props
}) => (
  <button {...props}>
    {icon && (
      <Image
        src={icon}
        alt={hint ?? onlyText(children)}
        width={width}
        height={height}
      />
    )}
    {children}
  </button>
)

export const InfoButton: FC<InfoButtonProps> = ({
  width,
  height,
  ...props
}) => (
  <button {...props}>
    <Image src={InfoIcon} alt="info" width={width} height={height} />
  </button>
)

export const ToolbarButton: FC<ToolbarButtonProps> = ({
  children,
  width = 25,
  height = 25,
  ...props
}) => (
  <div className={`${props.disabled && "disabled"}`}>
    <IconButton
      {...props}
      width={width}
      height={height}
      className="flex items-center self-stretch gap-5"
      hint={onlyText(children)}
    >
      <h5 className="font-semibold">{children}</h5>
    </IconButton>
  </div>
)

export const CopyButton: FC<CopyButtonProps> = ({ onClick, disabled }) => (
  <IconButton
    className={`rounded-full p-2 ${disabled ? "bg-blue-1" : "bg-gray-8"}`}
    onClick={onClick}
    disabled={disabled}
    icon={disabled ? CheckIcon : CopyIcon}
    hint="Copy"
    height={24}
    width={24}
  />
)

export const CopyButtonBW: FC<CopyButtonProps> = ({ onClick, disabled }) => (
  <IconButton
    className={`rounded-md p-2 ${disabled ? "bg-blue-1" : "bg-gray-8"}`}
    onClick={onClick}
    disabled={disabled}
    icon={disabled ? CheckIcon : CopyIconBW}
    hint="Copy"
    height={16}
    width={16}
  />
)

export const GrayBgButton = ({
  onClick,
  children,
}: ComponentPropsWithoutRef<"button">) => (
  <button
    className="font-semibold bg-gray-2 flex px-2.5 py-1 rounded-full"
    onClick={onClick}
  >
    <span className="text-xs text-gray-7">{children}</span>
  </button>
)

type ThreeDotsProps = {
  onClick?: () => void
}

export const ThreeDotsButton = ({ onClick }: ThreeDotsProps) => (
  <div
    className="w-[35px] h-[35px] bg-[#252525] rounded-full flex items-center justify-center space-x-0.5"
    onClick={onClick}
  >
    <div className="w-1 h-1 bg-white rounded-full"></div>
    <div className="w-1 h-1 bg-white rounded-full"></div>
    <div className="w-1 h-1 bg-white rounded-full"></div>
  </div>
)
