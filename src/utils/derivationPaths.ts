import { SupportedChainTypes } from "@/login"

export const DerivationPaths: Record<SupportedChainTypes, string> = {
  EVM: "m/44'/60'/0'/0/1",
  DOGE: "m/44'/3'/0'/0/1",
  DOGE_TESTNET: "m/44'/1'/0'/0/1",
}
