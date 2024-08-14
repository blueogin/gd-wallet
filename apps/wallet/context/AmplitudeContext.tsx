"use client"

import { init, reset, setUserId, track } from "@amplitude/analytics-browser"
import {
  FC,
  PropsWithChildren,
  createContext,
  useCallback,
  useEffect,
} from "react"

import { config } from "@/config"

type IAmplitudeContext = {
  track: (eventName: string, eventProperties?: any) => void
  setUserId: (userId: string | undefined) => void
  reset: () => void
}

export const AmplitudeContext = createContext<IAmplitudeContext>({
  track: () => {
    console.log("Amplitude not initialized", "track")
  },
  setUserId: () => {
    console.log("Amplitude not initialized", "setUserId")
  },
  reset: () => {
    console.log("Amplitude not initialized", "reset")
  },
})

const AmplitudeContextProvider: FC<PropsWithChildren> = ({ children }) => {
  const apiKey = config.amplitudeConfig.apiKey

  useEffect(() => {
    apiKey &&
      init(apiKey, {
        identityStorage: "none",
        defaultTracking: {
          sessions: true,
          attribution: false,
          formInteractions: false,
          fileDownloads: false,
        },
      })
  }, [])

  const trackFunction = useCallback(
    (eventName: string, eventProperties?: any) => {
      apiKey &&
        typeof window !== "undefined" &&
        track(eventName, eventProperties)
    },
    [],
  )

  const setUserIdFunction = useCallback((userId: string | undefined) => {
    apiKey && typeof window !== "undefined" && setUserId(userId)
  }, [])

  const resetFunction = useCallback(() => {
    apiKey && typeof window !== "undefined" && reset()
  }, [])

  return (
    <AmplitudeContext.Provider
      value={{
        track: trackFunction,
        setUserId: setUserIdFunction,
        reset: resetFunction,
      }}
    >
      {children}
    </AmplitudeContext.Provider>
  )
}

export default AmplitudeContextProvider
