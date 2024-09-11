import { type SignClientTypes } from "@walletconnect/types"
import { useMemo } from "react"
import { useSnapshot } from "valtio"

import { getChainName } from "ethers-utils"

import { walletConnectState } from "../../store/walletConnectStore"
import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { getIcon } from "./utils"
import Typography from "@/ui/typography/Typography"

export type Props = {
  sessionRequest: SignClientTypes.EventArguments["session_request"]
}

export const SessionRequestDialog = ({ sessionRequest }: Props) => {
  const { chainId } = sessionRequest.params
  const { sessions } = useSnapshot(walletConnectState)

  const { icons, name, url } =
    sessions.find((session) => session.topic === sessionRequest?.topic)?.peer
      .metadata || {}

  const icon = getIcon(url, icons)
  const formattedMessage = useMemo(() => {
    const data = sessionRequest.params.request.params
    let formattedData = data
    if (data instanceof Array) {
      formattedData = data.map((item: any) => {
        if (
          typeof item === "string" &&
          item.startsWith("{") &&
          item.endsWith("}")
        ) {
          try {
            return JSON.parse(item)
          } catch (error) {
            console.warn("Error parsing JSON", error)
          }
        }
        return item
      })
    }
    return JSON.stringify(formattedData, null, 2)
  }, [sessionRequest])

  return (
    <div className={styles.sessionProposalContent}>
      <SessionsHeader
        icon={icon}
        name={name}
        url={url}
        status={sessionRequest.params.request.method}
      />

      <div className={styles.sessionRequestDetailsRow}>
        <Typography style="16-600">Blockchain</Typography>
        <Typography style="14-400" color="--color-light-grey">
          {getChainName(Number(chainId?.split(":")[1]))}
        </Typography>
      </div>

      <div className={styles.sessionRequestDetailsRow}>
        <Typography style="16-600">Data Params</Typography>
        <pre className={styles.sessionRequestDetailsData}>
          {formattedMessage}
        </pre>
      </div>
    </div>
  )
}
