import { config } from "@/config"

export default function Page() {
  return config.env ? <div> Swap View Test</div> : null
}
