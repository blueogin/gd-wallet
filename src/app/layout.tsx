import { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"

import "./global.css"
import { PreloadResources } from "./preload-resources.tsx"
import { Dialog } from "@/ui/dialog/Dialog.tsx"
import { colors, contentSizes } from "@/ui/global-styles.ts"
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
  description: "Claim UBI and exchange cryptocurrencies with GoodWallet",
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
