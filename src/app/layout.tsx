import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Plumber Registration | NZ Plumber",
  description:
    "Register your New Zealand plumbing business. Share your business details, services and supporting documents in one secure form.",
  applicationName: "NZ Plumber",
  keywords: [
    "plumber",
    "plumber registration",
    "plumbing business",
    "New Zealand plumber",
    "trade registration",
  ],
  openGraph: {
    title: "Plumber Registration | NZ Plumber",
    description:
      "Register your plumbing business in New Zealand. Add your details, services and documents in a single step.",
    locale: "en_NZ",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a2239",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NZ" className={manrope.variable}>
      <body className="min-h-dvh bg-mist font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
