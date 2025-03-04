import { type SignClientTypes } from "@walletconnect/types"
import { MdError } from "react-icons/md"

import { useTranslation } from "translations"

import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { getIcon } from "./utils"
import { AVAILABLE_EVM_CHAINS } from "@/chain/chains"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { useSessionContext } from "@/login"
import Typography from "@/ui/typography/Typography"

export type Props = {
  sessionProposal: SignClientTypes.EventArguments["session_proposal"]
}

export const SessionProposalDialog = ({ sessionProposal }: Props) => {
  const { translations } = useTranslation()
  const { icons, url, name } = sessionProposal.params.proposer.metadata
  const icon = getIcon(url, icons)

  const { addresses } = useSessionContext()
  const evmAddress = addresses?.get("EVM")
  const trimmedEvmAddress =
    evmAddress?.slice(0, 6) + "..." + evmAddress?.slice(-4)

  const eip155 = sessionProposal.params.requiredNamespaces.eip155 as {
    methods: string[]
    chains: string[]
    events: string[]
  }

  const listOfChainIds =
    eip155?.chains.map((chain) => {
      return Number(chain.split(":")[1])
    }) ?? []

  return (
    <div className={styles.sessionProposalContent}>
      <SessionsHeader
        icon={icon}
        name={name}
        url={url}
        status={translations.walletConnect.readyToConnectStatus}
      />

      {listOfChainIds.length ? (
        <div className={styles.accountsBox}>
          <div className={styles.accountsRow}>
            <Typography style="14-400" color="--color-grey">
              Accounts
            </Typography>
            <Typography style="14-400" color="--color-grey">
              Chains
            </Typography>
          </div>

          {listOfChainIds.map((chainId) => (
            <div className={styles.accountsRow} key={chainId}>
              <Typography style="14-400">{trimmedEvmAddress}</Typography>
              <Typography style="14-400">
                {AVAILABLE_EVM_CHAINS.get(chainId)?.name ?? chainId}
                {AVAILABLE_EVM_CHAINS.has(chainId) ? (
                  <ChainIcon chainId={chainId} />
                ) : (
                  <MdError size={20} color={"red"} />
                )}
              </Typography>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
