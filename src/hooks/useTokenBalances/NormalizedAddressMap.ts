import { normalizedAddress } from "./utils"

export class NormalizedAddressMap<K extends string, V> extends Map<string, V> {
  get(key: K) {
    return super.get(normalizedAddress(key))
  }

  set(key: K, value: V) {
    return super.set(normalizedAddress(key), value)
  }

  has(key: K) {
    return super.has(normalizedAddress(key))
  }

  delete(key: K) {
    return super.delete(normalizedAddress(key))
  }
}
