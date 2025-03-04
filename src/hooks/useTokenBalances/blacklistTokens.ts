import { CELO_ADDRESS } from "ethers-utils"

import { NormalizedAddressMap } from "./NormalizedAddressMap"
import {
  CELO_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  FUSE_CHAIN_ID,
  HOLESKY_CHAIN_ID,
  SEPOLIA_CHAIN_ID,
} from "@/chain/chain-ids"

type ChainId = number
type Address = string

const ethBlacklistTokens = new NormalizedAddressMap([])

const fuseBlacklistTokens = new NormalizedAddressMap([])

//Remove the ERC20 representation of CELO-Native, so it doesn't gets displayed twice
const celoBlacklistTokens = new NormalizedAddressMap([[CELO_ADDRESS, {}]])

const holeskyBlackListTokens = new NormalizedAddressMap([])

const sepoliaBlackListTokens = new NormalizedAddressMap([])

export const BLACKLIST_TOKENS = new Map<
  ChainId,
  NormalizedAddressMap<Address, unknown>
>([
  [ETHEREUM_CHAIN_ID, ethBlacklistTokens],
  [FUSE_CHAIN_ID, fuseBlacklistTokens],
  [CELO_CHAIN_ID, celoBlacklistTokens],
  [HOLESKY_CHAIN_ID, holeskyBlackListTokens],
  [SEPOLIA_CHAIN_ID, sepoliaBlackListTokens],
])
