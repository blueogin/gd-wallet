import Typography from "@/ui/typography/Typography"

import packageJson from "../../../package.json"
import styles from "./VersionTag.module.css"

export default function VersionTag() {
  return (
    <div className={styles.versionTagContainer}>
      <Typography style="12-400" color="--color-dark-grey">
        Version {packageJson.version}
      </Typography>
    </div>
  )
}
