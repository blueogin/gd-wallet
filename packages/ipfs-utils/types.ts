import { TemplateExecutor } from "lodash"

export type Gateway = {
  index: number
  failed: number
  gateway: TemplateExecutor
}

export type CachedCID = {
  id: string
  dataurl: string
}

export type IPFSConfig = {
  ipfsGateways?: string
}
