import Typography from "@/ui/typography/Typography"

import styles from "./WalletConnectDialog.module.css"

export type Props = {
  title: string
  bodyText: string
}

export const GenericDialog = ({ title, bodyText }: Props) => {
  return (
    <>
      <Typography style="24-600" align="center">
        {title}
      </Typography>
      <pre className={styles.sessionRequestDetailsData}>{bodyText}</pre>
    </>
  )
}
