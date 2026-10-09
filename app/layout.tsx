import type { Metadata, Viewport } from "next";
import { Orbitron } from "next/font/google";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: { default: "Sala de juegos", template: "%s · Sala de juegos" },
  description: "Juegos para jugar en grupo: Impostor y Snake multijugador con teléfonos como mandos.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#07071a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <html lang="es" className={orbitron.variable} suppressHydrationWarning>
      <body className="bg-[#07071a] text-white min-h-screen min-h-dvh stars-bg">
        {children}
      </body>
    </html>
  );
}
