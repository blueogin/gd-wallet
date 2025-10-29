import { useState } from "react"
import Image, { type ImageProps } from "next/image"
import type { ChainId } from "@lifi/sdk"

import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import { Questionmark } from "../Icons"

type TokenLogoProps = {
  chainId: ChainId
  address: string
} & Pick<ImageProps, "width" | "height" | "alt" | "loader" | "style">

export const TokenLogo = ({
  chainId,
  address,
  ...imageProps
}: TokenLogoProps) => {
  const [imageError, setImageError] = useState(false)

  const imageSrc = `/api/tokens/${address}/${chainId}/logo`
  const finalSrc = imageError || !imageSrc ? Questionmark : imageSrc

  return (
    <Image
      {...imageProps}
      className="rounded-full"
      src={finalSrc}
      alt={imageProps.alt ?? ""}
      unoptimized
      width={imageProps.width ?? 32}
      height={imageProps.height ?? 32}
      blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
      placeholder="blur"
      onError={() => {
        setImageError(true)
      }}
    />
  )
}
