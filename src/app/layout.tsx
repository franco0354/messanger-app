import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { UnreadProvider } from "@/context/unread-context";
import { ThemeProvider } from "@/context/theme-context";
import { APP_META } from "@/lib/design-tokens";

// Max 2 weights across the entire app: 400 (Regular) & 600 (Semibold)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: APP_META.name,
  description: APP_META.tagline,
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#0E0E10" },
  ],
};

// Runs synchronously before first paint to prevent light/dark flicker
const THEME_INIT_SCRIPT = `
(function() {
  try {
    var pref = localStorage.getItem("messenger-theme") || localStorage.getItem("mode") || "system";
    var isDark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (isDark) {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.style.colorScheme = "light";
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased bg-canvas text-ink-primary`}>
        <ThemeProvider>
          <UnreadProvider>{children}</UnreadProvider>
          <Toaster
            position="bottom-right"
            toastOptions={{
              className:
                "!bg-surface !text-ink-primary !border !border-hairline !rounded-[12px] !shadow-float",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
