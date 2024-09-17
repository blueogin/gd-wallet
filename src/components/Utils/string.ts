import { isEmpty, isString, trim } from "lodash"

export const isStrEmpty = (strEntry: string) =>
  isEmpty(isString(strEntry) ? trim(strEntry) : strEntry)
