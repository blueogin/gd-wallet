import { put } from "@vercel/blob"
import { promises as fs } from "fs"

import { config } from "../../../../config"
import { capture } from "../tracking/amplitude"
import { AnalyticsEventTypes } from "@/analytics/types"
import { newVercelConfig } from "@/configServerless"

const LOCAL_JSON_PATH = process.cwd() + "/src/app/api/storage/local_cache.json"

export const updateCache = async <T>(data: T): Promise<void> => {
  if (!isSerializable(data)) throw new Error("Data is not serializable")

  const result =
    config.env === "production"
      ? saveDataToBlob("chains", data)
      : saveDataToLocalFile(data)
  return result.then(() =>
    capture({ type: AnalyticsEventTypes.TokensCacheUpdated }),
  )
}

const saveDataToBlob = async <T>(storagePath: string, data: T) =>
  put(storagePath, JSON.stringify(data), {
    access: "public",
    allowOverwrite: true,
  })

const saveDataToLocalFile = async <T>(data: T) =>
  fs.writeFile(LOCAL_JSON_PATH, JSON.stringify(data), { flag: "w" })

export const getFileFromStorage = async <T>(): Promise<T | null> => {
  try {
    if (config.env === "production") {
      const fullUrl = `${newVercelConfig.storage.baseUrl}chains`
      const response = await fetch(fullUrl)
      if (response.status !== 200) {
        throw new Error("Something went wrong while fetching storage file")
      }
      return (await response.json()) as T
    } else {
      const file = await fs.readFile(LOCAL_JSON_PATH, "utf8")

      if (file.trim() === "") {
        return null
      }
      return JSON.parse(file) as T
    }
  } catch (e: unknown) {
    console.error(e)
    return null
  }
}

const isSerializable = <T>(obj: T): boolean => {
  if (
    obj == undefined ||
    obj == null ||
    typeof obj === "boolean" ||
    typeof obj === "number" ||
    typeof obj === "string"
  ) {
    return true
  }

  if (typeof obj !== "object" && !Array.isArray(obj)) {
    return false
  }

  for (const key in obj) {
    if (!isSerializable(obj[key])) {
      return false
    }
  }

  return true
}
