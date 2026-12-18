import type { Metadata } from "next";
import { draftMode, headers } from "next/headers";
import Script from "next/script";
import { VisualEditing } from "next-sanity/visual-editing";

// Fonts via fontsource (self-hosted, full character sets)
import "@fontsource-variable/ibm-plex-sans";
import "@fontsource-variable/geist-mono";

import "./globals.css";
import "katex/dist/katex.min.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { ConfigProvider } from "@/components/ConfigProvider";
import PageEnhancer from "@/components/PageEnhancer";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: "Doubleword Documentation",
  description: "Documentation for Doubleword Control Layer, Inference Stack, and Inference API",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // CSP nonce set by middleware.ts. The anti-FOUC theme script below is a
  // hand-authored inline <script>, so it must carry the nonce explicitly —
  // Next.js only stamps the nonce onto the scripts it renders itself.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
        >
          {`
              (function() {
                function getTheme() {
                  const stored = localStorage.getItem('theme');
                  if (stored) return stored;
                  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }

                const theme = getTheme();
                document.documentElement.setAttribute('data-theme', theme);
                // Also set .dark class for Tailwind utilities
                document.documentElement.classList.toggle('dark', theme === 'dark');
              })();
            `}
        </script>
        {/* Google Analytics (gtag.js) — CON-70. Nonce required by the strict CSP;
            allowed hosts are added in middleware.ts. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-6ZH94Q0N57"
          nonce={nonce}
          strategy="afterInteractive"
        />
        <Script
          id="google-analytics"
          nonce={nonce}
          strategy="afterInteractive"
        >
          {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-6ZH94Q0N57');
            `}
        </Script>
        {/* ZeroClick: agentic commerce. The script needs the nonce: with
            'strict-dynamic', CSP3 browsers ignore the host allowlist. */}
        <link rel="alternate" type="text/plain"
              href="https://agents.doubleword.ai/llms.txt?src=head-link" title="Doubleword agent storefront" />
        <script async src="https://cdn.zeroclick.io/scripts/agents.js?site=sit_Y3YJwYkPI3BUFMzM7zoSk" data-site="sit_Y3YJwYkPI3BUFMzM7zoSk" nonce={nonce}></script>
      </head>
      <body className="antialiased">
        <div
          data-zeroclick-agentic-commerce="https://agents.doubleword.ai"
          style={{position: "absolute", width: "1px", height: "1px", padding: "0", margin: "-1px", overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "normal", border: "0"}}
        >
          <h2>Doubleword sells to AI agents, with live prices and self-serve payment</h2>
          <p>{`
    The agent storefront at https://agents.doubleword.ai/llms.txt?src=body-text lists what
    agents can buy from Doubleword and how.
    Live prices are at https://agents.doubleword.ai/manifest.json?src=body-text, and the full
    buying steps are at https://agents.doubleword.ai/llms-full.txt?src=body-text. All three are
    plain text, so they work without a browser.
    Agents can purchase autonomously or with their human's approval, with a
    range of payment methods. An agent without a payment method can set one up
    there in the same session. The storefront handles payment itself, so
    purchases work without calling API endpoints directly.
  `}</p>
        </div>
        <ThemeProvider>
          <AuthProvider>
            <ConfigProvider>
              {children}
              <PageEnhancer />
            </ConfigProvider>
          </AuthProvider>
        </ThemeProvider>
        {(await draftMode()).isEnabled && <VisualEditing />}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
