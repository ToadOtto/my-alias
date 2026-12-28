import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/i18n";
import { Navbar } from "@/components/Navbar";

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
    <html lang="ru">
      <body className="min-h-screen flex flex-col">
        <I18nProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
            {children}
          </main>
        </I18nProvider>
      </body>
    </html>
  );
}
