"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Plus, Smartphone, Users, Zap } from "lucide-react";
import {
  MAX_NAME_LENGTH,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
  type WordCounts,
} from "@alias/shared";
import { useI18n } from "@/i18n";
import { createRoom, fetchHealth } from "@/lib/api";

const NAME_STORAGE_KEY = "alias_player_name";

export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [wordCounts, setWordCounts] = useState<WordCounts | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
      if (saved) setName(saved);
    } catch {
      // ignore
    }
    fetchHealth().then((res) => {
      if (res?.words) setWordCounts(res.words);
    });
  }, []);

  const persistName = (clean: string) => {
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, clean);
    } catch {
      // ignore
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = sanitizeDisplayName(name, MAX_NAME_LENGTH);
    if (!clean) {
      setError(t.enterNameError);
      return;
    }
    persistName(clean);
    setCreating(true);
    try {
      const code = await createRoom();
      router.push(`/room/${code}`);
    } catch {
      setError(t.serverOffline);
      setCreating(false);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = sanitizeDisplayName(name, MAX_NAME_LENGTH);
    if (!clean) {
      setError(t.enterNameError);
      return;
    }
    const normalized = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(normalized)) {
      setError(t.invalidCode);
      return;
    }
    persistName(clean);
    router.push(`/room/${normalized}`);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-8">
      {/* Hero */}
      <div className="text-center space-y-2 pt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-semibold text-indigo-200">
          <Users className="h-3.5 w-3.5" />
          {t.tagline}
        </div>
        <h1 className="inline-block bg-gradient-to-br from-white via-slate-100 to-indigo-300 bg-clip-text pb-2 text-5xl font-black leading-[1.15] tracking-tight text-transparent sm:text-6xl">
          {t.appName}
        </h1>
        <p className="mx-auto max-w-xl text-sm text-slate-300 sm:text-base">
          {t.homeSubtitle}
        </p>

        {wordCounts && (wordCounts.ru > 0 || wordCounts.en > 0) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs font-semibold text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-emerald-200">
              <BookOpen className="h-3.5 w-3.5" />
              RU: {wordCounts.ru.toLocaleString()} {t.wordsCountUnit}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-indigo-200">
              <BookOpen className="h-3.5 w-3.5" />
              EN: {wordCounts.en.toLocaleString()} {t.wordsCountUnit}
            </span>
          </div>
        )}
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl backdrop-blur">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.yourName}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              placeholder={t.namePlaceholder}
              className="w-full rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-3 text-base font-medium text-white outline-none placeholder:text-slate-500 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
          >
            <Plus className="h-5 w-5" />
            {creating ? t.creating : t.createRoom}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 text-xs font-medium text-slate-500">{t.orJoin}</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleJoin} className="flex gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value).slice(0, 4))}
            placeholder={t.roomCodePlaceholder}
            maxLength={4}
            className="w-full rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-3 text-center font-mono text-lg font-black uppercase tracking-[0.25em] text-white outline-none placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/30"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
          >
            {t.joinRoom}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {error && (
          <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-center text-xs font-medium text-rose-200">
            {error}
          </p>
        )}

        <div className="border-t border-white/10 pt-4">
          <Link
            href="/local"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-left transition hover:bg-amber-500/20"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">{t.localModeButton}</p>
                <p className="text-xs text-amber-200/80">{t.localModeSubtitle}</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-300" />
          </Link>
        </div>
      </div>

      {/* Rules strip */}
      <div className="w-full rounded-3xl border border-white/10 bg-slate-900/50 p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-300">
          <Zap className="h-4 w-4 text-amber-400" />
          {t.rulesTitle}
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {t.rules.map((rule, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-2xl bg-white/5 p-3 text-xs text-slate-300"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/25 text-[11px] font-bold text-indigo-300">
                {idx + 1}
              </span>
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
