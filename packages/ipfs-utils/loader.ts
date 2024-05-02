import { Transaction, TransactionMode } from "dexie"
import { noop, sortBy } from "lodash"

import { createCIDCache } from "./cache"
import { Gateway } from "./types"
import { createGatewayUrlFactory, toV1 } from "./utils"

const emptyCacheItem = { dataurl: "" }

const defaultIPFSGateways =
  "https://cloudflare-ipfs.com/ipfs/{cid},https://ipfs.io/ipfs/{cid},https://{cid}.ipfs.dweb.link"

const fallback = async <T = unknown>(asyncFns: (() => Promise<T>)[]) =>
  asyncFns.reduce(
    (promise: Promise<T>, next) => promise.catch(next),
    Promise.reject(new Error("No input functions were provided")),
  )

export const createIPFSLoader = (ipfsGateways?: string) => {
  const cache = createCIDCache()
  const { cids } = cache

  const tx = <U>(
    mode: TransactionMode,
    scope: (trans: Transaction) => U | PromiseLike<U>,
  ) => cache.transaction<U>(mode, cids, scope)

  let gateways: Gateway[] = (ipfsGateways ?? defaultIPFSGateways)
    .split(",")
    .map((gateway, index) => ({
      index,
      failed: 0,
      gateway: createGatewayUrlFactory(gateway),
    }))

  const lookupGateways = async (cid: string) => {
    // try gateways and update failed counters
    try {
      const v1 = toV1(cid)

      return await fallback(
        gateways.map((gateway) => async () => requestGateway(v1, gateway)),
      )
    } finally {
      // doesn't changes gateway order if it have failed count < 3
      // the gateways failed more times will be moved to the end
      const failingAttemptsGreaterThree = ({ failed }: Gateway) =>
        failed < 3 ? 0 : failed

      // re order gateways. non-failing will keep priorities set in config
      gateways = sortBy(gateways, failingAttemptsGreaterThree, "index")
    }
  }

  const requestGateway = async (
    cidV1: string,
    gateway: Gateway,
  ): Promise<Blob> => {
    const { gateway: gatewayUrlFactory } = gateway
    const url = gatewayUrlFactory({ cid: cidV1 })

    try {
      // try gateway
      const response = await fetch(url, { method: "GET" })
      const blob = await response.blob()

      // reset failing attempts counter on success
      gateway.failed = 0
      return blob
    } catch (exception) {
      // increase it on error
      gateway.failed += 1
      throw exception
    }
  }

  const fetchAsDataUrl = async (cid: string): Promise<string> => {
    const blob = await lookupGateways(cid)

    return new Promise((resolve) => {
      const reader = new FileReader()

      reader.onloadend = () => resolve(reader.result as string)
      reader.readAsDataURL(blob)
    })
  }

  return async (cid: string): Promise<string> => {
    let { dataurl } =
      (await tx("r", async () => cids.get(cid))) ?? emptyCacheItem

    if (!dataurl) {
      dataurl = await fetchAsDataUrl(cid)
      // do not await unit stored, as we use transactions, next .get()
      // will wait unit table released after cache item stored
      tx("rw", async () => cids.put({ id: cid, dataurl })).catch(noop)
    }

    return dataurl
  }
}
