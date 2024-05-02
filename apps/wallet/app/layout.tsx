import dynamic from "next/dynamic"

import "./global.css"
import { PreloadResources } from "./preload-resources.tsx"
import { PHProvider } from "@/analytics/phProvider.tsx"
import AppContextProvider from "@/context/AppContext"

const TrackPageView = dynamic(() => import("./TrackPageView.tsx"), {
  ssr: false,
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html translate="no">
      <PHProvider>
        <body>
          <TrackPageView />
          <AppContextProvider>
            <div className="blue-theme">{children}</div>
          </AppContextProvider>
        </body>
      </PHProvider>
    </html>
  )
}

PreloadResources()
