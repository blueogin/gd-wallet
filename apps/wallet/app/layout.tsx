import { Metadata, Viewport } from "next"
import dynamic from "next/dynamic"

import "./global.css"
import { PreloadResources } from "./preload-resources.tsx"
import { PHProvider } from "@/analytics/phProvider.tsx"
import AppContextProvider from "@/context/AppContext"
import { Dialog } from "@/ui/dialog/Dialog.tsx"
import { Notifications } from "@/ui/notifications/Notifications.tsx"
import { textColors, contentSizes } from "@/ui/global-styles.ts"

const TrackPageView = dynamic(() => import("./TrackPageView.tsx"), {
  ssr: false,
})

export const viewport: Viewport = {
  themeColor: "#ffffff",
}

export const metadata: Metadata = {
  title: "GoodWallet",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 24x24 32x32 48x48" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.svg", type: "image/svg" },
    ],
    apple: "/apple-icon.png",
    other: [
      {
        rel: "mask-icon",
        url: "/safari-pinned-tab.svg",
        color: "#0c263d",
      },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html translate="no">
      <PHProvider>
        <body
          style={{
            maxWidth: contentSizes["--max-content-width"],
            margin: "0 auto",
            ...textColors,
          }}
        >
          <TrackPageView />
          <AppContextProvider>
            <div className="blue-theme">{children}</div>
          </AppContextProvider>

          <Notifications />
          <Dialog />
        </body>
      </PHProvider>
    </html>
  )
}

PreloadResources()
