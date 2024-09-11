import { type SignClientTypes } from "@walletconnect/types"
import { MdError } from "react-icons/md"

import { ALL, MAINNETS, getChainName } from "ethers-utils"
import { useTranslation } from "translations"

import { SessionsHeader } from "../SessionsHeader/SessionsHeader"
import styles from "./WalletConnectDialog.module.css"
import { getIcon } from "./utils"
import { ChainIcon } from "@/components/Typo/ChainIcon"
import { config } from "@/config"
import { useSessionContext } from "@/login"
import Typography from "@/ui/typography/Typography"

const SUPPORTED_CHAIN_IDS = config.includeTestnetTokens ? ALL : MAINNETS

export type Props = {
  sessionProposal: SignClientTypes.EventArguments["session_proposal"]
}

export const SessionProposalDialog = ({ sessionProposal }: Props) => {
  const { translations } = useTranslation()
  const { icons, url, name } = sessionProposal.params.proposer.metadata
  const icon = getIcon(url, icons)

  const { signer } = useSessionContext()
  const trimmedEvmAddress =
    signer?.EVM.address?.slice(0, 6) + "..." + signer?.EVM.address?.slice(-4)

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
                {SUPPORTED_CHAIN_IDS.includes(chainId)
                  ? getChainName(chainId)
                  : chainId}
                {SUPPORTED_CHAIN_IDS.includes(chainId) ? (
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
