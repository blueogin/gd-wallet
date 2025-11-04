import { useState } from "react"
import Image, { type ImageProps } from "next/image"
import type { ChainId } from "@lifi/sdk"

import { BASE64_TOKEN_LOADING_LOGO_ENCODED } from "@/utils/loadingLogoEncoded"

import { Questionmark } from "../Icons"
import { getChainIcon } from "../Typo/ChainIcon"

type TokenLogoProps = {
  chainId: ChainId
  address: string
  showChainBadge?: boolean
} & Pick<ImageProps, "width" | "height" | "alt" | "loader" | "style">

export const TokenLogo = ({
  showChainBadge = true,
  chainId,
  address,
  ...imageProps
}: TokenLogoProps) => {
  const [imageError, setImageError] = useState(false)

  const imageSrc = `/api/tokens/${address}/${chainId}/logo`
  const finalSrc = imageError || !imageSrc ? Questionmark : imageSrc

  return (
    <div className="relative flex-shrink-0">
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
      {showChainBadge && (
        <Image
          alt={`Logo of chain: ${chainId}`}
          unoptimized
          blurDataURL={BASE64_TOKEN_LOADING_LOGO_ENCODED}
          placeholder="blur"
          loader={({ src }) => src}
          src={getChainIcon(chainId)}
          className="absolute -bottom-1 -right-1 text-white bg-[#FFFFFF] rounded"
          width={15}
          style={{
            borderRadius: "40%",
            padding: "1px",
          }}
        />
      )}
    </div>
  )
}
