import Image from "next/image"

import {
  BASE_CHAIN_ID,
  BITCOIN_CHAIN_ID,
  BITCOIN_TESTNET_CHAIN_ID,
  BNB_CHAIN_ID,
  CELO_CHAIN_ID,
  DOGE_CHAIN_ID,
  DOGE_TESTNET_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  FUSE_CHAIN_ID,
  HOLESKY_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  POLYGON_CHAIN_ID,
  SEPOLIA_CHAIN_ID,
  SOLANA_CHAIN_ID,
  SOLANA_DEVNET_CHAIN_ID,
  XDC_CHAIN_ID,
} from "@/chain/chain-ids"

import AllIcon from "../Icons/networks/all.svg"
import BaseIcon from "../Icons/networks/base.svg"
import Bitcoin from "../Icons/networks/bitcoin.svg"
import BNBIcon from "../Icons/networks/bnb.svg"
import CeloIcon from "../Icons/networks/celo.png"
import Doge from "../Icons/networks/doge.svg"
import EthIcon from "../Icons/networks/eth.svg"
import FuseIcon from "../Icons/networks/fuse.jpeg"
import OptimismIcon from "../Icons/networks/optimism.svg"
import PolygonIcon from "../Icons/networks/polygon.svg"
import SolanaIcon from "../Icons/networks/solana.svg"
import XdcIcon from "../Icons/networks/XDC.svg"
import QuestionMarkIcon from "../Icons/questionmark.png"

export const getChainIcon = (chainId: number | null) => {
  if (chainId === null) {
    return AllIcon
  }
  switch (chainId) {
    case ETHEREUM_CHAIN_ID:
    case HOLESKY_CHAIN_ID:
    case SEPOLIA_CHAIN_ID:
      return EthIcon
    case OPTIMISM_CHAIN_ID:
      return OptimismIcon
    case BNB_CHAIN_ID:
      return BNBIcon
    case FUSE_CHAIN_ID:
      return FuseIcon
    case POLYGON_CHAIN_ID:
      return PolygonIcon
    case BASE_CHAIN_ID:
      return BaseIcon
    case CELO_CHAIN_ID:
      return CeloIcon
    case DOGE_CHAIN_ID:
    case DOGE_TESTNET_CHAIN_ID:
      return Doge
    case BITCOIN_CHAIN_ID:
    case BITCOIN_TESTNET_CHAIN_ID:
      return Bitcoin
    case SOLANA_CHAIN_ID:
    case SOLANA_DEVNET_CHAIN_ID:
      return SolanaIcon
    case XDC_CHAIN_ID:
      return XdcIcon
    default:
      return QuestionMarkIcon
  }
}

type ChainIconProps = {
  chainId: number | null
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
