import { IPFSConfig } from "ipfs-utils"

import { IPFSImage } from "../Utils/Components/IPFSImage"
import { withLinkWrapper } from "../Utils/Hoc/withLinkWrapper"

export type NewsItemProps = {
  gateways?: IPFSConfig["ipfsGateways"]
  imageCID?: string
  url: string
  headline: string
  description: string
  origin: string
  timeStamp: Date
  onClick?: () => void
}

export const TopNewsItem = withLinkWrapper()(
  ({
    imageCID,
    gateways,
    headline,
    description,
    origin,
    timeStamp,
    onClick,
  }: NewsItemProps) => (
    <div className="flex flex-col gap-y-2" onClick={onClick}>
      {imageCID && (
        <IPFSImage
          className="relative rounded-xl w-full h-32 object-cover "
          src={imageCID}
          gw={gateways}
          alt={headline}
          width="0"
          height="0"
          layout="responsive"
          unoptimized
        />
      )}
      <h3>{headline}</h3>
      <h6>{description}</h6>
      <div className="flex gap-1">
        <h6 className="rounded bg-gray-5 text-black font-bold px-1">
          {origin}
        </h6>
        <h6 className="text-gray-4">{timeStamp.toLocaleString()}</h6>
      </div>
    </div>
  ),
)

export const RegularNewsItem = withLinkWrapper()(
  ({
    imageCID,
    gateways,
    headline,
    origin,
    timeStamp,
    onClick,
  }: NewsItemProps) => (
    <div className="flex gap-1" onClick={onClick}>
      {imageCID && (
        <IPFSImage
          className="relative rounded-xl h-16 w-16 object-cover "
          src={imageCID}
          gw={gateways}
          alt={headline}
          width="16"
          height="16"
          unoptimized
        />
      )}
      <div className="flex flex-col">
        <h5>{headline}</h5>
        <div className="flex gap-1 py-2">
          <h6 className="rounded bg-gray-5 text-black font-bold px-1">
            {origin}
          </h6>
          <h6 className="text-gray-4">{timeStamp.toLocaleString()}</h6>
        </div>
      </div>
    </div>
  ),
)
