export const ETHEREUM: number = 1
export const FUSE: number = 122
export const HOLESKY: number = 17000
export const CELO: number = 42220
export const SEPOLIA: number = 11155111

export const MAINNETS = [ETHEREUM, FUSE, CELO]
export const TESTNETS = [HOLESKY, SEPOLIA]
export const ALL = [...MAINNETS, ...TESTNETS]

export const getChainName = (chain: number): string => {
  switch (chain) {
    case ETHEREUM:
      return "Ethereum"
    case FUSE:
      return "Fuse"
    case CELO:
      return "Celo"
    case HOLESKY:
      return "Holesky"
    case SEPOLIA:
      return "Sepolia"
    default:
      throw new Error(`Chain ID '${chain}' is not supported`)
  }
}

export const ZERO = BigInt(0)

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"

export const CELO_ADDRESS = "0x471ece3750da237f93b8e339c536989b8978a438"
