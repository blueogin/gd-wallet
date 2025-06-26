import { formatUnits, parseUnits } from "ethers"
import {
  address,
  assertTransactionIsFullySigned,
  getTransactionDecoder,
  getTransactionEncoder,
  lamports,
} from "gill"
import { useEffect, useMemo, useState } from "react"
import { useSnapshot } from "valtio"

import style from "../../SendView.module.css"
import { useFormSnapshot } from "../../hooks/form"
import { useSolPrioritizationFeeMicroLamports } from "../../hooks/solTransaction"
import { useSelectedTokens } from "../../hooks/transaction"
import { DetailsProps } from "./types"
import { getChainProvider } from "@/chain/provider/provider"
import { formatTokenValue, truncateString } from "@/components/Utils/format"
import { isNativeToken } from "@/ethers-utils"
import { sessionState } from "@/login/context/SessionContext/storage"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export const SVMDialogDetails = ({
  setSubmitTransaction,
  setIsValid,
}: DetailsProps) => {
  const { translations } = useTranslation()
  const sendTranslations = translations.send

  const formSnap = useFormSnapshot()
  const { toAddress, amount } = formSnap

  const { selectedToken } = useSelectedTokens()
  const prioritizationFeeMicroLamports = useSolPrioritizationFeeMicroLamports()

  const sessionSnap = useSnapshot(sessionState).session
  const [baseFeeLamports, setBaseFeeLamports] = useState<bigint>()
  const [computeUnits, setComputeUnits] = useState<bigint>()
  const [ataFeeLamports, setAtaFeeLamports] = useState<bigint>()
  const [refreshCounter, setRefreshCounter] = useState(0)

  useEffect(() => {
    setIsValid(false)
    if (selectedToken && sessionSnap && toAddress && amount) {
      const chainProvider = getChainProvider(selectedToken.chainId)

      switch (chainProvider.family) {
        case "SOLANA":
        case "SOLANA_DEVNET":
          const signers = sessionSnap.signer
          const signer = signers[chainProvider.family]
          if (!signer) {
            throw new Error("Signer not found")
          }

          const createTransaction = async () => {
            const source = address(signer.address)
            const destination = address(toAddress)
            const amountLamports = lamports(
              parseUnits(amount, selectedToken.decimals),
            )

            if (isNativeToken(selectedToken.address)) {
              setAtaFeeLamports(BigInt(0))
              return chainProvider.createSendSolTransaction(
                source,
                destination,
                amountLamports,
              )
            }
            const mint = address(selectedToken.address)
            const tokenProgram = chainProvider.getTokenProgramForMint(
              source,
              mint,
            )
            const ataCreationCost = await chainProvider.getAtaCreationCost(
              destination,
              mint,
              tokenProgram,
            )
            setAtaFeeLamports(ataCreationCost)
            return chainProvider.createSendSplTransaction(
              source,
              destination,
              mint,
              tokenProgram,
              amountLamports,
            )
          }

          //Solana transactions has to be submitted within ~90seconds of their creation (as they refer a blockhash), so we need to ensure its freshness
          const timeout = setTimeout(() => {
            setBaseFeeLamports(undefined)
            setComputeUnits(undefined)
            setAtaFeeLamports(undefined)
            setIsValid(false)
            setRefreshCounter((prev) => prev + 1)
          }, 60_000)

          createTransaction().then(async (tx) => {
            const baseFeeLamports = await chainProvider.getBaseFee(tx)
            setBaseFeeLamports(baseFeeLamports)

            const computeUnits = await chainProvider.getComputeUnits(tx)
            setComputeUnits(computeUnits)

            const signAndBroadcastTransaction = async () => {
              const encodedTx = getTransactionEncoder().encode(tx)
              const signedTx = await signer.signTransaction(encodedTx)
              const decodedSignedTx = getTransactionDecoder().decode(signedTx)
              assertTransactionIsFullySigned(decodedSignedTx)
              await chainProvider.broadcastTransaction(decodedSignedTx)
            }
            setIsValid(true)
            setSubmitTransaction(signAndBroadcastTransaction)
          })
          return () => clearTimeout(timeout)
        default:
          console.error(
            "Fatal error: unsupported chain type",
            chainProvider.family,
          )
      }
    }
  }, [
    refreshCounter,
    selectedToken,
    sessionSnap,
    toAddress,
    amount,
    setBaseFeeLamports,
    setSubmitTransaction,
    setIsValid,
  ])

  const baseFeeFormatted = useMemo(() => {
    if (!baseFeeLamports) {
      return undefined
    }
    return formatTokenValue(baseFeeLamports.toString(), "Lamports")
  }, [baseFeeLamports])

  const prioritizationFeeFormatted = useMemo(() => {
    if (
      prioritizationFeeMicroLamports === undefined ||
      computeUnits === undefined
    ) {
      return undefined
    }
    const prioritizationLamports =
      (prioritizationFeeMicroLamports * computeUnits) / BigInt(1_000_000)
    return formatTokenValue(prioritizationLamports.toString(), "Lamports")
  }, [computeUnits, prioritizationFeeMicroLamports])

  const ataFeeFormatted = useMemo(() => {
    if (ataFeeLamports === undefined) {
      return undefined
    }
    return formatTokenValue(ataFeeLamports.toString(), "Lamports")
  }, [ataFeeLamports])

  const totalFeeSolFormatted = useMemo(() => {
    if (baseFeeLamports === undefined) {
      return undefined
    }
    let totalFeeLamports = baseFeeLamports + (ataFeeLamports || BigInt(0))
    if (prioritizationFeeMicroLamports && computeUnits) {
      totalFeeLamports +=
        (prioritizationFeeMicroLamports * computeUnits) / BigInt(1_000_000)
    }
    return formatTokenValue(formatUnits(totalFeeLamports, 9), "SOL")
  }, [
    computeUnits,
    ataFeeLamports,
    baseFeeLamports,
    prioritizationFeeMicroLamports,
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
          {"Base Fee"}
        </Typography>
        <Typography style="14-400" align="right">
          {baseFeeFormatted ?? "Calculating..."}
        </Typography>
      </div>
      <div className={style.sendReviewInfoLine}>
        <Typography style="14-600" color="--color-grey" align="left">
          {"Prioritization Fee"}
        </Typography>
        <Typography style="14-400" align="right">
          {prioritizationFeeFormatted ?? "Calculating..."}
        </Typography>
      </div>
      {ataFeeLamports ? (
        <div className={style.sendReviewInfoLine}>
          <Typography style="14-600" color="--color-grey" align="left">
            {"ATA Creation Fee"}
          </Typography>
          <Typography style="14-400" align="right">
            {ataFeeFormatted ?? "Calculating..."}
          </Typography>
        </div>
      ) : null}
      <div className={style.sendReviewInfoLine}>
        <Typography style="14-600" color="--color-grey" align="left">
          {"Total Fee"}
        </Typography>
        <Typography style="14-400" align="right">
          {totalFeeSolFormatted ?? "Calculating..."}
        </Typography>
      </div>
    </div>
  )
}
