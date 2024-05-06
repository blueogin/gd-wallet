import { Provider as JotaiProvider, atom, useAtom } from "jotai"
import { useHydrateAtoms } from "jotai/utils"

import type { TokenIdentifier } from "@/tokens/types"

const addressAtom = atom<string | undefined>(undefined)
const amountAtom = atom<string | undefined>(undefined)
const tokenIdAtom = atom<TokenIdentifier | undefined>(undefined)
const ensAtom = atom<string | undefined>(undefined)

export const Provider = JotaiProvider

export const useHydrateTokenId = (token: TokenIdentifier | undefined) =>
  useHydrateAtoms([[tokenIdAtom, token]])

export const useToAddress = () => useAtom(addressAtom)
export const useAmount = () => useAtom(amountAtom)
export const useTokenId = () => useAtom(tokenIdAtom)
export const useToENS = () => useAtom(ensAtom)
