import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Plumbing Enquiry | NZ Plumber",
  description:
    "Send a plumbing enquiry to a licensed New Zealand plumber. Tell us about the job, attach photos, and request a preferred service date.",
  applicationName: "NZ Plumber",
  keywords: [
    "plumber",
    "plumbing enquiry",
    "New Zealand plumber",
    "emergency plumber",
    "Auckland plumber",
  ],
  openGraph: {
    title: "Plumbing Enquiry | NZ Plumber",
    description:
      "A simple, secure way to request a licensed plumber in New Zealand. Share the details and photos of the job in one step.",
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
