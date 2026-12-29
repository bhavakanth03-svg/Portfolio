import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, JetBrains_Mono } from "next/font/google";
import { PixelCursor } from "@/components/PixelCursor";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Bhavan's_Portfolio",
  description:
    "Cinematic scrollytelling portfolio featuring a real-time ASCII Envelope-to-Rose canvas animatic, raw WebGL2 caustic aurora shader, spatial Web Audio foley engine, 3D reel deck, and interactive terminal.",
};

export const viewport: Viewport = {
  themeColor: "#050509",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${cormorant.variable} ${jetbrains.variable}`}
    >
      <body className="bg-[#050509] text-white antialiased selection:bg-[#ff2e55]/35 selection:text-white">
        <PixelCursor />
        {children}
      </body>
    </html>
  );
}
