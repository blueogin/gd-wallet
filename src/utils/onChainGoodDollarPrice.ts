import { formatUnits } from "ethers/utils"

import { CELO_CHAIN_ID } from "@/chain/chain-ids"
import { getConnectedContract } from "@/ethers-utils/contracts"
import { getG$Decimals } from "@/gooddollar/config"

// G$/cUSD Uniswap V3 pool (Celo)
const POOL_ADDRESS = "0x9491d57c5687AB75726423B55AC2d87D1cDa2c3F"
const POOL_ABI = [
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
]

/**
 * Fetches G$ price from Uniswap V3 pool on Celo
 * @returns Formatted price or undefined if fetch fails
 */
export const getGoodDollarPrice = async (): Promise<string | undefined> => {
  try {
    // Get pool data from contract
    const contract = await getConnectedContract(
      CELO_CHAIN_ID,
      POOL_ADDRESS,
      POOL_ABI,
    )
    const { sqrtPriceX96 } = await contract.slot0()
    const displayDecimals = getG$Decimals(CELO_CHAIN_ID)

    // Convert to BigInt for precise calculation
    const sqrtPrice = BigInt(sqrtPriceX96.toString())
    const sqrtPriceSquared = sqrtPrice * sqrtPrice

    // Create 10^displayDecimals for precision
    const scalingFactor = BigInt(
      [...Array(displayDecimals)].reduce((acc) => acc + "0", "1"),
    )

    // Calculate price: (sqrtPrice)² × 10^decimals ÷ 2^192
    const price = (sqrtPriceSquared * scalingFactor) >> BigInt(192)

    return formatUnits(price.toString(), displayDecimals)
  } catch (error) {
    // Log error and return undefined on failure
    console.error(
      `Price fetch failed: ${error instanceof Error ? error.message : String(error)}`,
    )
    return undefined
  }
}
