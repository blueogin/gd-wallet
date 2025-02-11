export const ETHEREUM = 1 as const
export const FUSE = 122 as const
export const HOLESKY = 17000 as const
export const CELO = 42220 as const
export const SEPOLIA = 11155111 as const
export const POLYGON = 137 as const
export const BNB = 56 as const
export const OPTIMISM = 10 as const
export const BASE = 8453 as const

// See Lifi's ChainId enum
export const DOGE = 20000000000001 as const
export const DOGE_TESTNET = 20000000000002 as const

export const MAINNETS = [
  ETHEREUM,
  FUSE,
  CELO,
  POLYGON,
  BNB,
  BASE,
  OPTIMISM,
] as number[]
export const TESTNETS = [HOLESKY, SEPOLIA, DOGE, DOGE_TESTNET] as number[]
export const ALL = [...MAINNETS, ...TESTNETS] as number[]

export const getChainName = (chain: number): string => {
  switch (chain) {
    case ETHEREUM:
      return "Ethereum"
    case OPTIMISM:
      return "Optimism"
    case FUSE:
      return "Fuse"
    case CELO:
      return "Celo"
    case BASE:
      return "Base"
    case HOLESKY:
      return "Holesky"
    case SEPOLIA:
      return "Sepolia"
    case POLYGON:
      return "Polygon"
    case BNB:
      return "BNB"
    case DOGE:
      return "Doge"
    case DOGE_TESTNET:
      return "Doge Testnet"
    default:
      throw new Error(`Chain ID '${chain}' is not supported`)
  }
}

export const ZERO = BigInt(0)

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"

export const CELO_ADDRESS = "0x471ece3750da237f93b8e339c536989b8978a438"
