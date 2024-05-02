import { AggregateLoginParams, SingleLoginParams } from "@toruslabs/customauth"
import { useCallback } from "react"

import { getPrivateKeySession } from "../adapters/privatekey"
import {
  TorusNetwork,
  getTorusSession,
  torusAggregateLogin,
  torusLogin,
} from "../torus"
import { ISignerSession } from "../types"
import { useSessionContext } from "./context"

export const usePKeyLogin = (
  privateKey: string,
  userName?: string,
  profileImage?: string,
) =>
  useLogin(async () =>
    getPrivateKeySession(privateKey, "private_key", userName, profileImage),
  )

export const useTriggerTorusLogin = (
  network: TorusNetwork,
  web3authClientId: string,
  args: SingleLoginParams,
) =>
  useCallback(
    () => torusLogin(network, web3authClientId, args),
    [network, web3authClientId, args],
  )

export const useTriggerTorusAggregateLogin = (
  network: TorusNetwork,
  web3authClientId: string,
  args: AggregateLoginParams,
) =>
  useCallback(
    () => torusAggregateLogin(network, web3authClientId, args),
    [network, web3authClientId, args],
  )

export const useTorusLogin = (
  network: TorusNetwork,
  web3authClientId: string,
) => useLogin(async () => getTorusSession(network, web3authClientId))

const useLogin = (
  connectSession: () => Promise<ISignerSession>,
): (() => Promise<void>) => {
  const { setSession } = useSessionContext()

  return useCallback(async () => {
    const session = await connectSession()

    if (session) {
      setSession(session, true)
    }
  }, [connectSession, setSession])
}
