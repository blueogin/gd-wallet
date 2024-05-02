export type G$Contracts = "development" | "staging" | "production"

export type ClaimConfig = {
  contracts: G$Contracts
}

export type Apps = {
  identityUrl: string
  backend: string
}

export type ClaimStats = {
  claimers: number
  claimAmount: number
  distribution: number
  activeClaimers: number
}
