import type { Signer } from "ethers/providers"
import { map, max, noop, some, sum } from "lodash"
import { useCallback, useMemo } from "react"

import { CELO, FUSE } from "ethers-utils"
import { ClaimConfig, removeGoodIDPersonalData } from "gooddollar"

import { useG$Claim } from "./useG$Claim"

type ISigner = Pick<Signer, "getAddress" | "signTransaction" | "signMessage">

type UseG$ClaimMultichainOptions = {
  claimConfig: ClaimConfig
  address?: string
  signer?: ISigner
  userName?: string
  onMultiClaim: () => void
  onClaimInitiated?: (chainId: number, amount: number) => unknown
  onClaimSucceeded?: (chainId: number, amount: number) => unknown
  onClaimFailed?: (chainId: number, e: Error) => unknown
}

type UseG$ClaimMultichainHook = {
  g$MultiClaim: () => void
  isWhiteListed: boolean
  hasClaimed: boolean
  claimableAmountFuse: number
  claimableAmountCelo: number
  dailyNumberOfClaimers: number
  dailyClaimedAmount: number
  dailyTotalAmount: number
  nextClaim: Date | undefined
  whitelist: (redirectUrl?: string) => Promise<void>
  getWhitelistUrl: (redirectUrl?: string) => Promise<string>
  wasJustWhitelisted: () => boolean | undefined
  removePersonalData: () => Promise<void>
}

const useG$ClaimAtChain = (
  chainId: number,
  { ...options }: Omit<UseG$ClaimMultichainOptions, "onMultiClaim">,
) => {
  const claim = useG$Claim({
    ...options,
    chainId,
  })

  return claim
}

export const useG$ClaimMultichain = ({
  onMultiClaim = noop,
  ...options
}: UseG$ClaimMultichainOptions): UseG$ClaimMultichainHook => {
  const { signer, address } = options
  const fuseClaim = useG$ClaimAtChain(FUSE, options)
  const celoClaim = useG$ClaimAtChain(CELO, options)

  const claimApis = useMemo(
    () => [fuseClaim, celoClaim],
    [fuseClaim, celoClaim],
  )

  const aggregated = useMemo(() => {
    const claimStats = claimApis.map(
      ({ claimStats, whitelisted, claimAmount, hasClaimed }) => ({
        claimers: claimStats?.claimers ?? 0,
        claimedAmount: claimStats?.claimAmount ?? 0,
        distribution: claimStats?.distribution ?? 0,
        claimAmount: hasClaimed ? 0 : claimAmount,
        whitelisted,
      }),
    )

    const [
      { claimAmount: claimableAmountFuse },
      { claimAmount: claimableAmountCelo },
    ] = claimStats

    const isWhiteListed = some(claimStats, "whitelisted")
    const hasClaimed = sum(map(claimStats, "claimAmount")) <= 0

    return {
      hasClaimed,
      isWhiteListed,
      claimableAmountFuse,
      claimableAmountCelo,
      dailyNumberOfClaimers: max(map(claimStats, "claimers")) as number,
      dailyClaimedAmount: sum(map(claimStats, "claimedAmount")),
      dailyTotalAmount: sum(map(claimStats, "distribution")),
    }
  }, [claimApis])

  const g$MultiClaim = useCallback(() => {
    claimApis
      .filter(({ whitelisted, hasClaimed }) => whitelisted && !hasClaimed)
      .forEach(({ g$Claim }) => g$Claim())

    onMultiClaim()
  }, [claimApis, onMultiClaim])

  const removePersonalData = useCallback(async () => {
    if (signer && address) {
      await removeGoodIDPersonalData(signer, address)
    }
  }, [signer, address])

  const { whitelist, getWhitelistUrl, nextClaim, wasJustWhitelisted } =
    fuseClaim

  return {
    ...aggregated,
    nextClaim,
    whitelist,
    getWhitelistUrl,
    wasJustWhitelisted,
    g$MultiClaim,
    removePersonalData,
  }
}
