import localStorage from "react-secure-storage"
import { proxy } from "valtio"
import { subscribeKey } from "valtio/utils"

import { getPrivateKeySession } from "@/login/adapters/privatekey"
import { ISignerSession } from "@/login/types"

const SIGNER_SESSION_KEY = "SIGNER_SESSION"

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

type SessionState = {
  session: null | ISignerSession
  isLoading: boolean
}

export const sessionState = proxy<SessionState>({
  session: null,
  isLoading: true,
})

getSessionFromLocalStorage().then((session) => {
  sessionState.session = session
  sessionState.isLoading = false
})

export const setSession = (session: ISignerSession) => {
  sessionState.session = session
}

export const logout = () => {
  sessionState.session = null
}

subscribeKey(sessionState, "session", (session) => {
  if (session) {
    localStorage.setItem(SIGNER_SESSION_KEY, session)
  } else {
    localStorage.removeItem(SIGNER_SESSION_KEY)
  }
})
