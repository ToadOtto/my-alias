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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold tracking-tight text-white hover:opacity-90 transition"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Sparkles className="h-4 w-4 text-white" />
          </span>
          <span className="text-lg">{t.appName}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            title={muted ? t.soundOff : t.soundOn}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>

          <div className="flex rounded-xl border border-white/10 bg-white/5 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLocale("ru")}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                locale === "ru"
                  ? "bg-indigo-500 text-white shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                locale === "en"
                  ? "bg-indigo-500 text-white shadow"
                  : "text-slate-300 hover:text-white"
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
