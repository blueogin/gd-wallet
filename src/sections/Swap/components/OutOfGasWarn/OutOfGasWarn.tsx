import { useMemo } from "react"
import { MdOutlineLocalGasStation } from "react-icons/md"

import styles from "./OutOfGasWarn.module.css"
import { getChainName } from "@/chain/chains"
import { formatTokenValue } from "@/components/Utils/format"
import { formatUnits } from "@/ethers-utils"
import { useTokenBalances } from "@/hooks/useTokenBalances"
import { useTranslation } from "@/translations"
import { colors } from "@/ui/global-styles"
import Typography from "@/ui/typography/Typography"

export const OutOfGasWarn = (props: {
  requiredGasForSelectedRoute: Map<number, bigint>
}) => {
  const { translations } = useTranslation()

  const { title, text, seperator } =
    translations.swap.errors.insufficientBalanceForGas
  const { tokens } = useTokenBalances()

  const requiredGasForSelectedRouteFormatted = useMemo(() => {
    const gasAmounts = []
    for (const [chainId, requiredGas] of props.requiredGasForSelectedRoute) {
      const token = tokens?.getNativeBy({ chainId })
      if (token) {
        gasAmounts.push({
          token,
          amount: formatUnits(requiredGas, token.decimals),
        })
      }
    }
    return gasAmounts
  }, [props.requiredGasForSelectedRoute, tokens])

  return (
    <div className={styles.gasBox}>
      <Typography style="14-600" color="--color-red" align="left">
        <MdOutlineLocalGasStation size={20} color={colors["--color-red"]} />
        {title}
      </Typography>

      <Typography style="12-600" color="--color-light-grey">
        {text}
      </Typography>

      {requiredGasForSelectedRouteFormatted.map(({ token, amount }) => (
        <div key={token.chainId} className={styles.gasRow}>
          <Typography style="12-600" align="center" color="--color-light-grey">
            {`${formatTokenValue(amount, token.symbol)} ${seperator} ${getChainName(token.chainId)}`}
          </Typography>
        </div>
      ))}
    </div>
  )
}
