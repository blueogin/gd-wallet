import { BsExclamationCircleFill } from "react-icons/bs"

import { useTranslation } from "translations"
import Typography from "@/ui/typography/Typography"

import styles from "./WalletConnectDialog.module.css"

export type Props = {
  errorText: string
}

export const ErrorDialog = ({ errorText }: Props) => {
  const { translations } = useTranslation()
  return (
    <>
      <div className="flex items-center gap-2">
        <BsExclamationCircleFill size={32} color="red" />
        <Typography style="24-600" color="--color-red" align="center">
          {translations.walletConnect.errorTitle}
        </Typography>
      </div>
      <pre className={styles.sessionRequestDetailsData}>{errorText}</pre>
    </>
  )
}
