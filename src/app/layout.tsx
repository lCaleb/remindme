import type { Metadata, Viewport } from "next";
import { APP_NAME } from "@/config/app";
import { RegisterWorker } from "@/components/pwa/register-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME} · En preparación`,
  description: "Un espacio sencillo para organizar compromisos, pagos y dinero.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: APP_NAME },
  icons: { apple: "/pwa/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO">
      <body>{children}{process.env.NODE_ENV === "production" && <RegisterWorker />}</body>
    </html>
  );
}
