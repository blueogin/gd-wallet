"use client"

import {
  FC,
  PropsWithChildren,
  createContext,
  useCallback,
  useState,
} from "react"

import {
  clearSessionFromLocalStorage,
  getSessionFromLocalStorage,
  storeSessionToLocalStorage,
} from "./storage"
import { throwContextMissing } from "@/context/utils"
import { useEffectOnce } from "@/hooks/utils"
import type { ISigner, ISignerSession } from "@/login/types"

type ISessionContext = Partial<ISignerSession> & {
  isLoading: boolean
  address?: string
  logout?: () => Promise<void>
  setSession(session: Promise<ISignerSession>, persist: boolean): Promise<void>
}

const throwUserContextMissing = throwContextMissing("SessionContext")

export const SessionContext = createContext<ISessionContext>({
  isLoading: true,
  setSession: throwUserContextMissing,
  logout: throwUserContextMissing,
})

export const SessionProvider: FC<PropsWithChildren> = ({ children }) => {
  const [userName, setUserName] = useState<string>()
  const [profileImage, setProfileImage] = useState<string>()
  const [address, setAddress] = useState<string>()
  const [signer, setSigner] = useState<ISigner>()
  const [authProvider, setAuthProvider] = useState<string>()
  const [isLoading, setIsLoading] = useState(true)

  const setSession = useCallback(
    async (sessionProm: Promise<ISignerSession>, persist: boolean) => {
      try {
        setIsLoading(true)
        const session = await sessionProm
        const { signer, profileImage, authProvider } = session
        const address = await signer.getAddress()
        const username = session.userName ?? address

        setUserName(username)
        setProfileImage(profileImage)
        setAddress(address)
        setSigner(signer)
        setAuthProvider(authProvider)

        if (persist) {
          storeSessionToLocalStorage(session)
        }
      } finally {
        setIsLoading(false)
      }
    },
    [setUserName, setProfileImage, setSigner],
  )

  const logout = useCallback(async () => {
    setAddress(undefined)
    setUserName(undefined)
    setProfileImage(undefined)
    setSigner(undefined)
    setAuthProvider(undefined)

    clearSessionFromLocalStorage()
  }, [])

  useEffectOnce(() => {
    getSessionFromLocalStorage().then((session) => {
      if (session) {
        setSession(Promise.resolve(session), false)
      } else {
        clearSessionFromLocalStorage()
      }
      setIsLoading(false)
    })
  }, [setSession, setIsLoading])

  return (
    <SessionContext.Provider
      value={{
        isLoading,
        userName,
        profileImage,
        address,
        signer,
        authProvider,
        setSession,
        logout,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}
