import localStorage from "react-secure-storage"

import { getPrivateKeySession } from "@/login/adapters/privatekey"
import { ISignerSession } from "@/login/types"

const SIGNER_SESSION_KEY = "SIGNER_SESSION"

export const clearSessionFromLocalStorage = async () =>
  localStorage.removeItem(SIGNER_SESSION_KEY)

export const storeSessionToLocalStorage = async (session: ISignerSession) => {
  localStorage.setItem(SIGNER_SESSION_KEY, session)
}

export const getSessionFromLocalStorage =
  async (): Promise<ISignerSession | null> => {
    const sessionJSON = localStorage.getItem(SIGNER_SESSION_KEY)
    if (!sessionJSON || typeof sessionJSON !== "object") {
      return null
    }
    return await fromJSON(sessionJSON)
  }

const fromJSON = async (
  sessionJSON: Partial<ISignerSession>,
): Promise<ISignerSession | null> => {
  switch (sessionJSON.type) {
    case "PRIVATE_KEY":
      const { userName, profileImage, authProvider, masterSeed } = sessionJSON
      if (masterSeed) {
        return await getPrivateKeySession(
          masterSeed,
          authProvider ?? "NA",
          userName,
          profileImage,
        )
      }
  }
  return null
}
