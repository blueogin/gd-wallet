import { config } from "@/config"

export default function Page() {
  return config.env !== "production" ? <div> Swap View Test</div> : null
}
