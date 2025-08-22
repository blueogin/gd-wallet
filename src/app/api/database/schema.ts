import {
  bigint,
  index,
  integer,
  pgTable,
  primaryKey,
  varchar,
} from "drizzle-orm/pg-core"

export const tokensTable = pgTable(
  "tokens",
  {
    chainId: bigint("chainId", { mode: "number" }).notNull(),
    address: varchar("address").notNull(),
    logoURI: varchar("logoURI"),
    name: varchar("name").notNull(),
    symbol: varchar("symbol").notNull(),
    decimals: integer("decimals").notNull(),
    priceUSD: varchar("priceUSD"),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.chainId, table.address] }),
    index("chainId_idx").on(table.chainId),
    index("address_idxs").on(table.address),
  ],
)
