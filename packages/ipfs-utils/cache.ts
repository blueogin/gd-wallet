import Dexie, { Table } from "dexie"
import { once } from "lodash"

import { CachedCID } from "./types"

class CIDCache extends Dexie {
  readonly cids!: Table<CachedCID>

  constructor() {
    super("CIDCache")

    this.version(1).stores({
      cids: "id, dataurl",
    })
  }
}

export const createCIDCache = once(() => new CIDCache())
