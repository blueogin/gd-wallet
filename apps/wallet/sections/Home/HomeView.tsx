import TabSection from "./components/TabSection"
import WalletSection from "./components/WalletSection"

export default function HomeView({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 overflow-y-scroll h-screen no-scrollbar">
      <WalletSection>{children}</WalletSection>
      <TabSection />
    </div>
  )
}
