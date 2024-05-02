"use client"

import { isString, memoize, template } from "lodash"
import { CID } from "multiformats/cid"

const cidRegexp = /^[\w\d]+$/i

export const toV1 = (cid: string): string => CID.parse(cid).toV1().toString()

// checks is string a valid CID. it should be at least 40 chars length and contrain only letters & numbers
export const isValidCID = (source: string): boolean =>
  isString(source) && source.length >= 40 && cidRegexp.test(source)

export const createGatewayUrlFactory = memoize((gatewayUrlTemplate) =>
  template(gatewayUrlTemplate, { interpolate: /{\s*(\S+?)\s*}/g }),
)
