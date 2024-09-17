import Image, { StaticImageData } from "next/image"
import { BsGlobe } from "react-icons/bs"
import { IoIosCheckmarkCircle } from "react-icons/io"

import { useTranslation } from "translations"

import style from "./SessionsHeader.module.css"
import Typography from "@/ui/typography/Typography"

export const SessionsHeader = (props: {
  icon: string | StaticImageData
  name?: string
  url?: string
  status?: string
}) => {
  const { translations } = useTranslation()

  return (
    <div className={style.sessionHeaderContainer}>
      <Image
        loader={({ src }) => src ?? ""}
        src={props.icon}
        alt="icon"
        width={64}
        height={64}
        className={style.sessionHeaderImage}
      />
      <div style={{ marginBottom: "8px" }}>
        <Typography style="24-600" align="center">
          {props?.name}
        </Typography>
      </div>

      <div style={{ marginBottom: "24px" }}>
        <Typography style="14-400" color="--color-grey">
          <BsGlobe />
          {props?.url}
        </Typography>
      </div>

      <Typography style="20-600" color="--color-blue">
        {props.status ?? (
          <>
            {translations.walletConnect.connectedStatus}
            <IoIosCheckmarkCircle />
          </>
        )}
      </Typography>
    </div>
  )
}
