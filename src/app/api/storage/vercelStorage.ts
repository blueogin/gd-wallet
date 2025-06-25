import { put, PutBlobResult } from "@vercel/blob";
import { promises as fs } from 'fs';

export const updateCache = async <T>(
  data: T,
  useLocal: boolean
): Promise<PutBlobResult | undefined> => {
  if (!isSerializable(data)) throw new Error("Data is not serializable")

  if (useLocal) {
    await saveDataToLocalFile(data)
  } else {
    return await saveDataToBlob('chains', data)
  } 
}

const saveDataToBlob = async <T>(
  storagePath: string,
  data: T
): Promise<PutBlobResult> => {
  return await put(storagePath, JSON.stringify(data), {
    access: "public",
    allowOverwrite: true,
  })
}

const saveDataToLocalFile = async <T>(
  data: T
): Promise<void> => {
  const path = process.cwd() + '/src/app/api/storage/local_cache.json'
  const options = { flag: 'w' }
  const dataToWrite = JSON.stringify(data)

  await fs.writeFile(path, dataToWrite, options)
}

const isSerializable = <T>(obj: T): boolean => {
  if(
    obj == undefined ||
    obj == null ||
    typeof obj === 'boolean' ||
    typeof obj === 'number' ||
    typeof obj === 'string'
  ) {
    return true
  }

  if (typeof obj !== 'object' && !Array.isArray(obj)) {
    return false
  }

  for (const key in obj) {
    if (!isSerializable(obj[key])) {
      return false
    }
  }

  return true
}
