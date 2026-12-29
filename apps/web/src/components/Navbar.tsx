"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Volume2, VolumeX, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n";
import { isSoundMuted, setSoundMuted } from "@/lib/sound";

export function Navbar() {
  const { locale, setLocale, t } = useI18n();
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(isSoundMuted());
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080809]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-normal tracking-wide text-zinc-50 transition hover:opacity-85"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-white/[0.06] text-zinc-100">
            <Sparkles className="h-4 w-4 text-zinc-100" />
          </span>
          <span className="text-2xl leading-none">{t.appName}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            title={muted ? t.soundOff : t.soundOn}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.05] text-zinc-200 transition hover:bg-white/[0.1]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-zinc-500" /> : <Volume2 className="h-4 w-4 text-zinc-100" />}
          </button>

          <div className="flex rounded-xl border border-white/[0.12] bg-white/[0.05] p-0.5 text-sm font-normal tracking-wider">
            <button
              type="button"
              onClick={() => setLocale("ru")}
              className={`rounded-lg px-2.5 py-1 transition ${
                locale === "ru"
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-lg px-2.5 py-1 transition ${
                locale === "en"
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
