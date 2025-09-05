import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"

import "./global.css"

import { Dialog } from "@/ui/dialog/Dialog.tsx"
import { colors, contentSizes } from "@/ui/global-styles.ts"
import { Notifications } from "@/ui/notifications/Notifications.tsx"

import { PreloadResources } from "./preload-resources.tsx"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
})

export const viewport: Viewport = {
  themeColor: "#000",
  width: "device-width",
  initialScale: 1,
  userScalable: false,
}

export const metadata: Metadata = {
  title: "GoodWallet",
  description: "Claim UBI and swap cryptocurrencies with GoodWallet",
  appleWebApp: {
    title: "GoodWallet",
    statusBarStyle: "black",
    capable: true,
    startupImage: "/icon/192.png",
  },
  icons: {
    icon: [
      { url: "favicon.ico", type: "image/icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/icons/192-padded.png", sizes: "192x192", type: "image/png" },
    ],
    other: [],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html translate="no" className={inter.variable}>
      <body
        style={{
          maxWidth: contentSizes["--max-content-width"],
          margin: "0 auto",
          ...colors,
        }}
      >
        <div className="blue-theme">{children}</div>
        <Notifications />
        <Dialog />
      </body>
    </html>
  )
}

PreloadResources()
