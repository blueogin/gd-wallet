import { Card } from "./Snippet/Card/Card"
import { formatTokenValue, formatUSDValue } from "./Utils/format"

type ProfileCardProps = {
  address?: string
  userName?: string
  profileImage?: string
  aggregatedUsdValue?: string
  aggregatedEthValue?: string
  onClickOptions?: () => void
}

export const ProfileCard = ({
  address,
  userName,
  profileImage,
  aggregatedUsdValue,
  aggregatedEthValue,
}: ProfileCardProps) => {
  const ethFormatted =
    aggregatedEthValue !== undefined
      ? formatTokenValue(aggregatedEthValue)
      : undefined
  const usdFormatted =
    aggregatedUsdValue !== undefined
      ? formatUSDValue(aggregatedUsdValue)
      : undefined
  const isLoadingValue = aggregatedUsdValue === undefined

  return (
    <Card
      copyText={address}
      header={userName}
      image={profileImage}
      secondRowHeader={
        <div className={isLoadingValue ? "invisible" : ""}>
          {ethFormatted ? (
            <>
              <span className="font-semibold">{ethFormatted}</span>{" "}
              <span className="text-xl">ETH</span>
            </>
          ) : (
            "N/A"
          )}
        </div>
      }
      secondRow={
        <div className={isLoadingValue ? "invisible" : ""}>
          {usdFormatted ? usdFormatted : "N/A"}
        </div>
      }
    />
  )
}
