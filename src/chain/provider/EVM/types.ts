import { ChainProvider, EVM_FAMILY } from "@/chain/types"

export type EVMProvider = {
  family: typeof EVM_FAMILY
} & ChainProvider
