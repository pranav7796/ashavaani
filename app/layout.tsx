import type { Metadata, Viewport } from "next"
import Script from "next/script"
import DisplayPrefs from "@/components/DisplayPrefs"
import RegisterSW from "@/components/RegisterSW"
import "./globals.css"

export const metadata: Metadata = {
  title: "AshaVaani",
  description: "Voice-first home visit register for ASHA and ANM workers.",
  applicationName: "AshaVaani",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: "#0b6e62",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Script id="large-text-pref" strategy="beforeInteractive">
          {`try{if(localStorage.getItem("ashavaani-large")==="1")document.documentElement.dataset.large="1"}catch(e){}`}
        </Script>
        <DisplayPrefs />
        <RegisterSW />
        {children}
      </body>
    </html>
  )
}
