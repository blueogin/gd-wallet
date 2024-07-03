import { CELO_ADDRESS } from "ethers-utils"

import { NormalizedAddressMap } from "./NormalizedAddressMap"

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
  [1, ethBlacklistTokens],
  [122, fuseBlacklistTokens],
  [42220, celoBlacklistTokens],
  [17000, holeskyBlackListTokens],
  [11155111, sepoliaBlackListTokens],
])
