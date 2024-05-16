import { CELO, FUSE } from "ethers-utils"
import { syncWhitelist } from "gooddollar"

import {
  Claim,
  Faucet,
  MultichainGoodDollarAPI,
  UseMultichainGoodDollarOptions,
  Whitelist,
} from "./types"
import { useClaim } from "./useClaim"
import { useFaucet } from "./useFaucet"
import { useWhitelist } from "./useWhitelist"
import { AnalyticsEventTypes } from "@/analytics/types"
import { useAnalytics } from "@/analytics/useAnalytics"

export const useMultichainGoodDollar = (
  options: UseMultichainGoodDollarOptions,
): MultichainGoodDollarAPI => {
  const { captureEvent } = useAnalytics()
  const fuseOptions = { chainId: FUSE, ...options }
  const celoOptions = { chainId: CELO, ...options }

  const whitelist: Whitelist = {
    [FUSE]: useWhitelist(fuseOptions),
    [CELO]: useWhitelist(celoOptions),
  }
  const areWhitelistsLoading = Object.values(whitelist).some((w) => w.isLoading)
  const faucet: Faucet = {
    [FUSE]: useFaucet(fuseOptions),
    [CELO]: useFaucet(celoOptions),
  }
  const claim: Claim = {
    [FUSE]: useClaim(fuseOptions),
    [CELO]: useClaim(celoOptions),
  }
  const areClaimsLoading = Object.values(claim).some((w) => w.isLoading)

  // Sync whitelisting to CELO
  const syncWhitelists = async (address: string) => {
    if (whitelist[FUSE].isWhitelisted && !whitelist[CELO].isWhitelisted) {
      const wasSynced = await syncWhitelist(address)
      if (wasSynced) {
        captureEvent({
          type: AnalyticsEventTypes.GoodDollarWhitelistSynced,
          address,
        })
      }
    }
  }

  return {
    areWhitelistsLoading,
    whitelist,
    faucet,
    areClaimsLoading,
    claim,
    syncWhitelists,
  }
}
