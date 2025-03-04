import { type SignClientTypes } from "@walletconnect/types"
import { useMemo } from "react"
import { useSnapshot } from "valtio"

import { EIP155_SIGNING_METHODS } from "../../data/EIP155Data"
import { walletConnectState } from "../../store/walletConnectStore"
import {
  getSignParamsMessage,
  getSignTypedDataParamsData,
} from "../../utils/HelperUtils"
import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { getIcon } from "./utils"
import { getChainName } from "@/chain/chains"
import Typography from "@/ui/typography/Typography"

export type Props = {
  sessionRequest: SignClientTypes.EventArguments["session_request"]
}

const safelyParsedString = (str: string) => {
  try {
    return JSON.parse(str)
  } catch (error) {
    console.warn(`Error parsing JSON`, error)
  }
  return str
}

const stringify = (data: unknown) => JSON.stringify(data, null, 2)

export const SessionRequestDialog = ({ sessionRequest }: Props) => {
  const { chainId } = sessionRequest.params
  const { sessions } = useSnapshot(walletConnectState)

  const { icons, name, url } =
    sessions.find((session) => session.topic === sessionRequest?.topic)?.peer
      .metadata || {}

  const icon = getIcon(url, icons)

  const formattedMessage = useMemo(() => {
    const data = sessionRequest.params.request.params
    if (data instanceof Array) {
      switch (sessionRequest.params.request.method) {
        case EIP155_SIGNING_METHODS.PERSONAL_SIGN:
        case EIP155_SIGNING_METHODS.ETH_SIGN:
          return getSignParamsMessage(data)
        case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA:
        case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA_V3:
        case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA_V4:
          const { domain, message } = getSignTypedDataParamsData(data)
          return stringify({ domain, message })
        default:
          return stringify(
            data.map((item: unknown) => {
              if (
                typeof item === "string" &&
                item.startsWith("{") &&
                item.endsWith("}")
              ) {
                return safelyParsedString(item)
              }
              return item
            }),
          )
      }
    }
    return stringify(data)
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
