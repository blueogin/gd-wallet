import { proxy, ref } from "valtio"
import { subscribeKey } from "valtio/utils"

import { getPrivateKeySession } from "@/login/adapters/privatekey"
import { ISignerSession } from "@/login/types"

const SIGNER_SESSION_KEY = "SIGNER_SESSION"

export const getSessionFromLocalStorage =
  async (): Promise<ISignerSession | null> => {
    if (typeof localStorage === "undefined") {
      return null
    }
    const session = localStorage.getItem(SIGNER_SESSION_KEY)
    if (!session) {
      return null
    }
    const sessionJSON = JSON.parse(session)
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
          "localStorage",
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

export const setSession = (session: ISignerSession | null) => {
  sessionState.session = session && ref(session)
  sessionState.isLoading = false
}

export const logout = () => {
  setSession(null)
}

getSessionFromLocalStorage().then(setSession)

if (typeof localStorage !== "undefined") {
  subscribeKey(sessionState, "session", (session) => {
    if (session) {
      localStorage.setItem(SIGNER_SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SIGNER_SESSION_KEY)
    }
  })
}
