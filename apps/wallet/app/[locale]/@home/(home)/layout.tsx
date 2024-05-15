import TabSection from "./TabSection"
import WalletSection from "./WalletSection"

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex-1 overflow-y-scroll h-screen no-scrollbar">
      <WalletSection>{children}</WalletSection>
      <TabSection />
    </div>
  )
}
