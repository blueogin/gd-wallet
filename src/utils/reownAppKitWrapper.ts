export const WC_URI_CODE_STORAGE_KEY = "WALLET_CONNECT_URI"
export const WC_QUERY_PARAM_REQUEST_ID_SESSION_STORAGE_KEY =
  "WALLET_CONNECT_REQUEST_ID"

export type RequestIdInSessionStorage = {
  requestId: string
  sessionTopic: string
}

export const setUriInStorage = (value: string) => {
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(WC_URI_CODE_STORAGE_KEY, JSON.stringify(value))
  }
}

export const setAppKitSessionInfo = (value: RequestIdInSessionStorage) => {
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(
      WC_QUERY_PARAM_REQUEST_ID_SESSION_STORAGE_KEY,
      JSON.stringify(value),
    )
  }
}

export const getUriFromStorage = (): string | null => {
  if (typeof sessionStorage === "undefined") {
    return null
  }
  const value = sessionStorage.getItem(WC_URI_CODE_STORAGE_KEY)
  return value
}

export const getAppKitSessionValues = (): RequestIdInSessionStorage | null => {
  if (typeof sessionStorage === "undefined") {
    return null
  }
  const value = sessionStorage.getItem(
    WC_QUERY_PARAM_REQUEST_ID_SESSION_STORAGE_KEY,
  )
  if (!value) return null
  return JSON.parse(value) as RequestIdInSessionStorage
}
