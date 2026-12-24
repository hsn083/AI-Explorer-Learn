import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { GOOGLE_SITE_VERIFICATION_CODE, SITE_URL } from "@/lib/site-url";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AI Explorer | Practical Online Courses in Pakistan",
    template: "%s | AI Explorer",
  },
  applicationName: "AI Explorer",
  description: "Learn practical AI, design, video editing, digital marketing, and web development skills with flexible online courses from AI Explorer.",
  keywords: [
    "online courses Pakistan",
    "digital skills courses",
    "AI courses",
    "web development courses",
    "graphic design courses",
    "video editing courses",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
  },
  verification: { google: GOOGLE_SITE_VERIFICATION_CODE },
  openGraph: {
    title: "AI Explorer | Practical Online Courses in Pakistan",
    description: "Learn practical digital skills and build your career with flexible online courses from AI Explorer.",
    type: "website",
    siteName: "AI Explorer",
    locale: "en_PK",
  },
  twitter: {
    card: "summary",
    title: "AI Explorer | Practical Online Courses in Pakistan",
    description: "Learn practical digital skills and build your career with flexible online courses from AI Explorer.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "any" },
      { url: "/favicon.png", type: "image/png", sizes: "48x48" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "AI Explorer",
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+923143111118",
        contactType: "customer support",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "AI Explorer",
      url: SITE_URL,
      inLanguage: "en-PK",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
