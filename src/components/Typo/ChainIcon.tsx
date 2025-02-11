import Image from "next/image"

import AllIcon from "../Icons/networks/all.svg"
import BaseIcon from "../Icons/networks/base.svg"
import BNBIcon from "../Icons/networks/bnb.svg"
import CeloIcon from "../Icons/networks/celo.png"
import Doge from "../Icons/networks/doge.svg"
import EthIcon from "../Icons/networks/eth.svg"
import FuseIcon from "../Icons/networks/fuse.jpeg"
import OptimismIcon from "../Icons/networks/optimism.svg"
import PolygonIcon from "../Icons/networks/polygon.svg"
import QuestionMarkIcon from "../Icons/questionmark.png"

export const getChainIcon = (chainId: number) => {
  switch (chainId) {
    case 0:
      return AllIcon
    case 1:
      return EthIcon
    case 10:
      return OptimismIcon
    case 56:
      return BNBIcon
    case 122:
      return FuseIcon
    case 137:
      return PolygonIcon
    case 8453:
      return BaseIcon
    case 17000: // Holesky
      return EthIcon
    case 42220:
      return CeloIcon
    case 11155111: // Sepolia
      return EthIcon
    case 20000000000001: // Doge
      return Doge
    case 20000000000002: // Doge Testnet
      return Doge
    default:
      return QuestionMarkIcon
  }
}

type ChainIconProps = {
  chainId: number
  chainName?: string
}

export const ChainIcon = ({ chainId, chainName }: ChainIconProps) => {
  return (
    <Image
      className="rounded-full"
      src={getChainIcon(chainId)}
      alt={chainName ?? "chainId: " + chainId}
      width={20}
      height={20}
    />
  )
}
