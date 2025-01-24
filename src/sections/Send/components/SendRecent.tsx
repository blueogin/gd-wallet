import Jazzicon, { jsNumberForAddress } from "react-jazzicon"
import useSWRImmutable from "swr/immutable"

import styles from "../SendView.module.css"
import { LoadingSpinner } from "@/components/Snippet/LoadingSpinner"
import { truncateString } from "@/components/Utils/format"
import { config } from "@/config"
import { getAddressENSName } from "@/ethers-utils"
import { useLedger } from "@/hooks/useLedger"
import { useSessionContext } from "@/login"
import { useTranslation } from "@/translations"
import GradBox from "@/ui/grad-box/GradBox"
import Typography from "@/ui/typography/Typography"

export const SendRecent = (props: {
  onSelectAddress: (address: string) => void
}) => {
  const { signer } = useSessionContext()
  const sendTranslations = useTranslation().translations.send

  const { isLoading: isLoadingLedger, recentTransfers } = useLedger(
    signer?.EVM.address,
    config.lifiConfig.chainIds,
  )

  const { data: historyItems, isLoading: isLoadingHistoryItems } =
    useSWRImmutable(recentTransfers, (transfers) => {
      return Promise.all(
        transfers.map(async (item) => ({
          address: item.to,
          ens: await getAddressENSName(item.to),
        })),
      )
    })

  if (isLoadingLedger || isLoadingHistoryItems) return <LoadingSpinner />

  return (
    <GradBox align="start" fullWidth borderColor="--color-dark-grey">
      <div className={styles.recentAddressContainer}>
        <Typography style="16-600">{sendTranslations.recent}</Typography>

        <div className={styles.historyItemsContainer}>
          {historyItems?.map((tx, index) => (
            <div
              key={tx.address}
              className={styles.recentAddressItem}
              onClick={() =>
                props.onSelectAddress(tx.ens ? tx.ens : tx.address)
              }
              tabIndex={index}
            >
              <Jazzicon diameter={32} seed={jsNumberForAddress(tx.address)} />
              <div className={styles.recentAddressItemText}>
                <Typography style="12-400">
                  {tx.ens ? tx.ens : truncateString(tx.address, 14, 14)}
                </Typography>
                {tx.ens ? (
                  <Typography style="12-400" color="--color-grey">
                    {truncateString(tx.address, 14, 14)}
                  </Typography>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </GradBox>
  )
}
