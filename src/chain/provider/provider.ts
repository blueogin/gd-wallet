import { AVAILABLE_CHAINS } from "../chains"
import { Chain, ChainFamily } from "../types"
import { getEVMProvider } from "./EVM/evmProvider"
import { EVMProvider } from "./EVM/types"

const evmChain: EVMProvider = getEVMProvider()

export const getChainProvider = (chainId: number | Chain) => {
  let family: ChainFamily
  if (typeof chainId === "number") {
    const chain = AVAILABLE_CHAINS.get(chainId)
    if (!chain) {
      throw new Error(`Chain ID '${chainId}' is not supported`)
    }
    family = chain.family
  } else {
    family = chainId.family
  }

  switch (family) {
    case "EVM":
      return evmChain
    default:
      throw new Error(`Chain family '${family}' is not supported!`)
  }
}
