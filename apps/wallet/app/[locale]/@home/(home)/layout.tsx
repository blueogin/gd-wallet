import HomeView from "@/sections/Home/HomeView"

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <HomeView>{children}</HomeView>
}
