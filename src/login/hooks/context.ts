import { useSnapshot } from "valtio"

import {
  logout,
  sessionState,
  setSession,
} from "../context/SessionContext/storage"
import { ISignerSession } from "../types"

export type ISessionContext = Partial<ISignerSession> & {
  isLoading: boolean
  logout?: () => void
  setSession(session: ISignerSession): void
}

export const useSessionContext = (): ISessionContext => {
  const { session, isLoading } = useSnapshot(sessionState)
  return { ...session, isLoading, setSession, logout }
}
