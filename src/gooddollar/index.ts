"use client"
import { multicall3ChainAddress } from "ethers-multicall-provider"

multicall3ChainAddress["50"] = "0xfb152Fc469A3E9154f8AA60bbD6700EcBC357A54" // xdc multicall3 address

export { configureContracts } from "./config"
export * from "./methods"
export type { ClaimConfig } from "./types"
export { formatG$, parseG$ } from "./utils"
