import Image from "next/image"

import { Questionmark } from "@/components/Icons"
import { formatTokenValue, formatUSDValue } from "@/components/Utils/format"

type ProfileCardProps = {
  userName?: string
  profileImage?: string
  aggregatedUsdValue?: string
  aggregatedEthValue?: string
  onClickOptions?: () => void
}

export const ProfileCard = ({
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
    <div
      className={[
        "bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px relative rounded-2xl",
        isLoadingValue ? "animate-pulse " : "",
      ].join(" ")}
    >
      <div
        className={
          "flex bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to blur-xl absolute -z-10 stick-to-parent"
        }
      />
      <div className={"flex flex-col p-5 rounded-2xl bg-black"}>
        <div className={"flex flex-col gap-8"}>
          <div className="flex gap-3 justify-between">
            <div className="flex items-center gap-3">
              <div>
                {profileImage ? (
                  <Image
                    alt={userName ?? ""}
                    src={profileImage ?? Questionmark}
                    unoptimized
                    placeholder="empty"
                    height={34}
                    width={34}
                    style={{
                      borderRadius: "50%",
                      height: "34px",
                      width: "34px",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div className="rounded-full w-[35px] h-[35px]" />
                )}
              </div>
              <div className="items-start">
                <h5>{userName}</h5>
              </div>
            </div>
          </div>

          <div className={"flex gap-3 justify-between items-end"}>
            <div className={isLoadingValue ? "opacity-10" : ""}>
              <div className="text-4xl text-gradient-color">
                <span className="font-semibold">{ethFormatted ?? "N/A"}</span>{" "}
                <span className="text-xl">ETH</span>
              </div>
              <h4>{usdFormatted ?? "N/A"}</h4>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
