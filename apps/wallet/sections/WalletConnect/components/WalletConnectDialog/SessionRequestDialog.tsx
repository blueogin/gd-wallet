import { type SignClientTypes } from "@walletconnect/types"
import { useSnapshot } from "valtio"

import { getChainName } from "ethers-utils"

import { walletConnectState } from "../../store/walletConnectStore"
import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { getIcon } from "./utils"
import { useSessionContext } from "@/login"
import Typography from "@/ui/typography/Typography"

export type Props = {
  sessionRequest: SignClientTypes.EventArguments["session_request"]
}

export const SessionRequestDialog = ({ sessionRequest }: Props) => {
  const { chainId } = sessionRequest.params
  const { sessions } = useSnapshot(walletConnectState)
  const evmAddress = useSessionContext().signer?.EVM.address

  const { icons, name, url } =
    sessions.find((session) => session.topic === sessionRequest?.topic)?.peer
      .metadata || {}

  const icon = getIcon(url, icons)

  const getMessage = (
    sessionRequest: SignClientTypes.EventArguments["session_request"],
  ) => {
    const data = sessionRequest.params.request.params as string[]
    const method = sessionRequest.params.request.method
    let message = data.find((item) => item !== evmAddress) ?? ""
    if (method.includes("signTypedData")) message = JSON.parse(message).message
    return message
  }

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
          {JSON.stringify(getMessage(sessionRequest), null, 2)}
        </pre>
      </div>
    </div>
  )
}
