import { PutBlobResult, put } from "@vercel/blob"
import { promises as fs } from "fs"

import { config } from "../../../../config"
import { capture } from "../tracking/amplitude"
import { AnalyticsEventTypes } from "@/analytics/types"
import { newVercelConfig } from "@/configServerless"

const LOCAL_JSON_PATH = "/src/app/api/storage/local_cache.json"

export const updateCache = async <T>(
  data: T,
): Promise<PutBlobResult | undefined> => {
  if (!isSerializable(data)) throw new Error("Data is not serializable")

  if (config.env === "production") {
    return saveDataToBlob("chains", data).then((blobRes: PutBlobResult) => {
      capture({ type: AnalyticsEventTypes.TokensCacheUpdated })
      return blobRes
    })
  } else {
    await saveDataToLocalFile(data)
  }
}

const saveDataToBlob = async <T>(
  storagePath: string,
  data: T,
): Promise<PutBlobResult> => {
  return await put(storagePath, JSON.stringify(data), {
    access: "public",
    allowOverwrite: true,
  })
}

const saveDataToLocalFile = async <T>(data: T): Promise<void> => {
  const path = process.cwd() + LOCAL_JSON_PATH
  const options = { flag: "w" }
  const dataToWrite = JSON.stringify(data)
  await fs.writeFile(path, dataToWrite, options)
}

export const getFileFromStorage = async <T>(): Promise<T | null> => {
  try {
    if (config.env === "production") {
      const fullUrl = `${newVercelConfig.storage.baseUrl}chains`
      const response = await fetch(fullUrl)
      if (response.status !== 200)
        throw new Error("Something went wrong while fetching storage file")
      return (await response.json()) as T
    } else {
      const path = process.cwd() + LOCAL_JSON_PATH
      const file = await fs.readFile(path, "utf8")

      if (file.trim() === "") return null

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
