import { GoogleAnalytics } from "@next/third-parties/google"
import { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"

import "./global.css"
import { PreloadResources } from "./preload-resources.tsx"
import { config } from "@/config"
import AmplitudeContextProvider from "@/context/AmplitudeContext.tsx"
import { Dialog } from "@/ui/dialog/Dialog.tsx"
import { contentSizes, textColors } from "@/ui/global-styles.ts"
import { Notifications } from "@/ui/notifications/Notifications.tsx"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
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
const gaId = config.googleAnalyticsConfig.id

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html translate="no" className={inter.variable}>
      {gaId && <GoogleAnalytics gaId={gaId} />}
      <body
        style={{
          maxWidth: contentSizes["--max-content-width"],
          margin: "0 auto",
          ...textColors,
        }}
      >
        <AmplitudeContextProvider>
          <div className="blue-theme">{children}</div>
          <Notifications />
          <Dialog />
        </AmplitudeContextProvider>
      </body>
    </html>
  )
}

PreloadResources()
