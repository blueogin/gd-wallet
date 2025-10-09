import { inArray, sql } from "drizzle-orm"

import { AVAILABLE_CHAINS_IDS } from "@/chain/chains"
import { tokensDBConfig } from "@/configServerless"

import { tokensTable } from "../database/schema"
import type { SelectTokens, StorageContext, UpsertTokens } from "./types"

let dbInstance:
  | ReturnType<typeof import("drizzle-orm/neon-http").drizzle>
  | ReturnType<typeof import("drizzle-orm/pglite").drizzle>
  | undefined

const getDB = async () => {
  if (!dbInstance) {
    if (
      tokensDBConfig.url.startsWith("postgres://") ||
      tokensDBConfig.url.startsWith("postgresql://")
    ) {
      const { drizzle } = await import("drizzle-orm/neon-http")
      dbInstance = drizzle(tokensDBConfig.url)
    } else if (tokensDBConfig.url.startsWith("pglite://")) {
      const { drizzle } = await import("drizzle-orm/pglite")
      dbInstance = drizzle(tokensDBConfig.url.split("pglite://")[1])
    } else {
      throw new Error("Invalid database URL prefix.")
    }
  }
  return dbInstance
}

export const dbContext: StorageContext = {
  async getAll(): Promise<SelectTokens> {
    const db = await getDB()
    const result = await db
      .select()
      .from(tokensTable)
      .where(inArray(tokensTable.chainId, AVAILABLE_CHAINS_IDS))

    //Arrange into byChainId struct, before returning
    const selectedTokens: SelectTokens = {}
    result.forEach((token) => {
      const { chainId } = token
      if (!selectedTokens[chainId]) {
        selectedTokens[chainId] = [token]
      } else {
        selectedTokens[chainId].push(token)
      }
    })
    return selectedTokens
  },
  async upsert(newTokens: UpsertTokens) {
    /**
     * Postgres limits the number of query params to 65535, so we process each chain separately
     * instead of one big array
     */
    const db = await getDB()
    await Promise.all(
      Object.values(newTokens).map(async (tokens) => {
        if (!tokens || tokens.length === 0) {
          return
        }

        const excludedPrice = sql.raw(`excluded."${tokensTable.priceUSD.name}"`)
        const excludedUpdatedAt = sql.raw(
          `excluded."${tokensTable.updatedAt.name}"`,
        )
        const excludedLogoURI = sql.raw(
          `excluded."${tokensTable.logoURI.name}"`,
        )

        return db
          .insert(tokensTable)
          .values(tokens)
          .onConflictDoUpdate({
            target: [tokensTable.chainId, tokensTable.address],
            set: {
              priceUSD: excludedPrice,
              logoURI: excludedLogoURI,
              updatedAt: excludedUpdatedAt,
            },
            setWhere: sql`${excludedPrice} is not null`,
          })
      }),
    )
  },
}
