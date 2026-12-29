import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/i18n";
import { Navbar } from "@/components/Navbar";
import { WordFieldBackground } from "@/components/WordFieldBackground";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "My Alias — Online Multiplayer Word Game",
  description:
    "Online Alias clone for up to 8 players in teams with Russian & English dictionaries (100k words).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={instrumentSerif.variable}>
      <body className="min-h-screen flex flex-col">
        <WordFieldBackground />
        <I18nProvider>
          <Navbar />
          <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
            {children}
          </main>
        </I18nProvider>
      </body>
    </html>
  );
}
