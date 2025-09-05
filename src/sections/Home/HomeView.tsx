import InstallApp from "@/components/InstallApp/InstallApp"

import { WalletConnectDialog } from "../WalletConnect/components/WalletConnectDialog/WalletConnectDialog"
import TabSection from "./components/TabSection"
import WalletSection from "./components/WalletSection"

export default function HomeView({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 overflow-y-scroll h-full no-scrollbar">
      <WalletSection>{children}</WalletSection>
      <TabSection />
      <InstallApp />
      <WalletConnectDialog />
    </div>
  )
}
