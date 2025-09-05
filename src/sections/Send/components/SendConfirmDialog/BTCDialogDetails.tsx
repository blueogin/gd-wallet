import { useEffect, useMemo, useState } from "react"
import { formatUnits, parseUnits } from "ethers"
import { useSnapshot } from "valtio"

import { getChainProvider } from "@/chain/provider/provider"
import {
  formatTokenValue,
  formatValue,
  truncateString,
} from "@/components/Utils/format"
import { TxDirection } from "@/hooks/useLedger/types"
import { sessionState } from "@/login/context/SessionContext/storage"
import { activityHistoryStore } from "@/stores/transactionHistoryStore"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

import { useNetworkFeePerByteSats } from "../../hooks/btcTransaction"
import { useFormSnapshot } from "../../hooks/form"
import { useSelectedTokens } from "../../hooks/transaction"
import style from "../../SendView.module.css"
import type { DetailsProps } from "./types"

export const BTCDialogDetails = ({
  setSubmitTransaction,
  setIsValid,
}: DetailsProps) => {
  const { translations } = useTranslation()
  const sendTranslations = translations.send

  const formSnap = useFormSnapshot()
  const { addPropagatingTx } = useSnapshot(activityHistoryStore)
  const { toAddress, amount } = formSnap

  const { selectedToken } = useSelectedTokens()

  const sessionSnap = useSnapshot(sessionState).session

  const [totalFee, setTotalFee] = useState<number>()

  const feePerByteSats = useNetworkFeePerByteSats()

  const totalFeeNative = useMemo(() => {
    if (totalFee && selectedToken) {
      return formatUnits(Math.ceil(totalFee), selectedToken.decimals)
    }
    return undefined
  }, [totalFee, selectedToken])

  useEffect(() => {
    setIsValid(false)
    if (selectedToken && sessionSnap && toAddress && amount && feePerByteSats) {
      const chainProvider = getChainProvider(selectedToken.chainId)
      switch (chainProvider.family) {
        case "BTC":
        case "BTC_TESTNET":
        case "DOGE":
        case "DOGE_TESTNET": {
          const signers = sessionSnap.signer
          const signer = signers[chainProvider.family]
          if (!signer) {
            throw new Error("Signer not found")
          }

          const amountSats = parseUnits(amount, selectedToken.decimals)
          if (amountSats < chainProvider.DUST_AMOUNT) {
            console.warn(
              `Transaction amount (${amountSats}) is below the dust threshold (${chainProvider.DUST_AMOUNT}). PSBT creation skipped.`,
            )
            return
          }

          chainProvider
            .createSendToPSBT(
              signer.address,
              toAddress,
              amountSats,
              feePerByteSats,
            )
            .then((psbt) => {
              const bytesRequired =
                chainProvider.calculateNetworkFeeBytesRequired(
                  psbt.inputCount,
                  2,
                )
              setTotalFee(bytesRequired * feePerByteSats)

              const signAndBroadcast = () =>
                signer
                  .signPsbt(psbt)
                  .then(chainProvider.broadcastTransaction)
                  .then((txId) =>
                    addPropagatingTx({
                      hash: txId,
                      chainId: selectedToken.chainId,
                      method: "Sent",
                      from: signer.address,
                      to: toAddress,
                      tokenAddress: selectedToken.address,
                      amount: amount,
                      timestamp: new Date().getTime() / 1000,
                      txDirection: TxDirection.OUTGOING,
                    }),
                  )
              setSubmitTransaction(signAndBroadcast)
              setIsValid(true)
            })
            .catch((error) => {
              console.error("Failed to create PSBT", error)
            })
          return
        }
        default:
          console.error(
            "Fatal error: unsupported chain type",
            chainProvider.family,
          )
      }
    }
  }, [
    selectedToken,
    sessionSnap,
    toAddress,
    amount,
    feePerByteSats,
    setTotalFee,
    setSubmitTransaction,
    setIsValid,
    addPropagatingTx,
  ])

  return (
    <div className={style.sendReviewInfo}>
      <div className={style.sendReviewInfoLine}>
        <Typography style="14-600" color="--color-grey" align="left">
          {sendTranslations.to}
        </Typography>
        <Typography style="14-400" align="right">
          {truncateString(toAddress, 8, 8)}
        </Typography>
      </div>

      <div className={style.sendReviewInfoLine}>
        <Typography style="14-600" color="--color-grey" align="left">
          {"Fee Rate"}
        </Typography>
        <Typography style="14-400" align="right">
          {feePerByteSats
            ? formatValue(feePerByteSats, {
                symbol: "Sats/B",
                precision: 2,
                useLargeNumberFormat: true,
              })
            : "N/A"}
        </Typography>
      </div>

      <div className={style.sendReviewInfoLine}>
        <Typography style="14-600" color="--color-grey" align="left">
          {"Total Fee"}
        </Typography>
        <Typography style="14-400" align="right">
          {totalFeeNative
            ? formatTokenValue(totalFeeNative, selectedToken?.symbol)
            : "N/A"}
          {" ("}
          {totalFee
            ? formatValue(totalFee, {
                symbol: "Sats",
                precision: 2,
                useLargeNumberFormat: true,
              })
            : "N/A"}
          {")"}
        </Typography>
      </div>
    </div>
  )
}
