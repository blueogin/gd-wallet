import { Web3WalletTypes } from "@walletconnect/web3wallet"

import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { Questionmark } from "@/components/Icons"
import Typography from "@/ui/typography/Typography"

export type Props = {
  authRequest: Web3WalletTypes.AuthRequest
}

export const AuthRequestDialog = ({ authRequest }: Props) => {
  const { icons, name, url } = authRequest.params.requester.metadata || {}

  return (
    <div className={styles.sessionProposalContent}>
      <SessionsHeader
        icon={icons?.[0] ?? Questionmark}
        name={name}
        url={url}
        status={"auth_request"}
      />

      <div className={styles.sessionRequestDetailsRow}>
        <Typography style="16-600">Data Params</Typography>
        <pre className={styles.sessionRequestDetailsData}>
          {JSON.stringify(authRequest.params.cacaoPayload, null, 2)}
        </pre>
      </div>
    </div>
  )
}
