import { getSdkError } from "@walletconnect/utils"
import { useCallback, useState } from "react"
import { useSnapshot } from "valtio"

import { useTranslation } from "translations"

import { walletConnectState } from "../../store/walletConnectStore"
import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import { getIcon } from "../WalletConnectDialog/utils"
import style from "./SessionsStatus.module.css"
import Typography from "@/ui/typography/Typography"

export const SessionsStatus = () => {
  const { translations } = useTranslation()

  const snap = useSnapshot(walletConnectState)
  const sessions = snap.sessions
  const walletConnectInstance = snap.walletConnectInstance
  const refreshSessions = snap.refreshSessions

  const [isLoading, setIsLoading] = useState(false)

  const onDisconnectAll = useCallback(async () => {
    if (!walletConnectInstance || "initializing" === walletConnectInstance) {
      throw new Error("WalletConnect not initialized")
    }
    try {
      setIsLoading(true)
      await Promise.all(
        sessions.map((s) =>
          walletConnectInstance.disconnectSession({
            topic: s.topic,
            reason: getSdkError("USER_DISCONNECTED"),
          }),
        ),
      )
    } finally {
      refreshSessions()
      setIsLoading(false)
    }
  }, [walletConnectInstance, sessions, refreshSessions])

  return (
    <ul className={style.listContainer}>
      {sessions.map(({ peer, topic }) => (
        <li key={topic} className={style.listElement}>
          <SessionsHeader
            icon={getIcon(peer.metadata.url, peer.metadata.icons)}
            name={peer.metadata.name}
            url={peer.metadata.url}
          />

          <button
            type="button"
            onClick={onDisconnectAll}
            disabled={isLoading}
            className={style.disconnectButton}
          >
            <Typography style="16-600" color="--color-red">
              {translations.walletConnect.disconnectBtnText}
            </Typography>
          </button>
        </li>
      ))}
    </ul>
  )
}
