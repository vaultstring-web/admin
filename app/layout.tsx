import type { Metadata } from "next"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { AuthProvider } from "@/contexts/AuthContext"
import { IntlProvider } from "@/components/providers/intl-provider"
import { getLocale, getMessages } from "next-intl/server"
import "./globals.css"

export const metadata: Metadata = {
  title: "VaultString",
  description: "Cross border payment and wallet system",
  icons: {
    icon: "/icons/favicon.svg",
    shortcut: "/icons/favicon.svg",
    apple: "/icons/favicon.svg",
  },
}

import { Toaster } from "@/components/ui/toaster"
import { Toaster as Sonner } from "sonner"

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <IntlProvider locale={locale} messages={messages}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <AuthProvider>
              {children}
              <Toaster />
              <Sonner position="top-right" expand={true} richColors />
            </AuthProvider>
          </ThemeProvider>
        </IntlProvider>
      </body>
    </html>
  )
}
