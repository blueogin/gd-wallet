"use client"

import { memoize } from "lodash"
import Image from "next/image"
import { ComponentProps, FC, useEffect, useState } from "react"

import { IPFSConfig, createIPFSLoader } from "ipfs-utils"

const getIPFSLoader = memoize((gateways) => createIPFSLoader(gateways))

export type IPFSImageProps = Omit<ComponentProps<typeof Image>, "src"> & {
  // let's shorten "gateways" prop name same way as source => src
  gw?: IPFSConfig["ipfsGateways"]
  // set src prop to string only
  src?: string
}

export const IPFSImage: FC<IPFSImageProps> = ({ src, gw, ...props }) => {
  const [dataUrl, setDataUrl] = useState<string>()

  useEffect(() => {
    setDataUrl(undefined)

    if (src) {
      getIPFSLoader(gw)(src).then(setDataUrl)
    }
  }, [setDataUrl, src]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!dataUrl) {
    // placeholder goes here
    return null
  }

  return <Image {...props} src={dataUrl} /> // eslint-disable-line jsx-a11y/alt-text
}
