import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import ServiceWorkerRegister from "./_components/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: {
    default: "Leads",
    template: "%s | Devsomeware Leads",
  },
  description: "Devsomeware lead management dashboard.",
  manifest: "/leads.webmanifest",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  appleWebApp: {
    capable: true,
    title: "DSW Leads",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/admin-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/admin-icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/admin-icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: null,
  twitter: null,
};

export const viewport: Viewport = {
  themeColor: "#050505",
  viewportFit: "cover",
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ServiceWorkerRegister />
      {children}
    </>
  );
}
