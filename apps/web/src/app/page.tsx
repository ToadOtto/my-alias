"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Smartphone } from "lucide-react";
import {
  MAX_NAME_LENGTH,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from "@alias/shared";
import { useI18n } from "@/i18n";
import { createRoom } from "@/lib/api";

const NAME_STORAGE_KEY = "alias_player_name";

export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
      if (saved) setName(saved);
    } catch {
      // ignore
    }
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
      <div className="pt-4 text-center">
        <div
          className="inline-block px-10 py-3"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(8,8,9,0.88) 0%, rgba(8,8,9,0.56) 54%, rgba(8,8,9,0) 80%)",
          }}
        >
          <h1 className="block text-7xl font-normal leading-none tracking-tight text-zinc-50 [text-shadow:0_2px_28px_rgba(0,0,0,0.95)] sm:text-8xl md:text-9xl">
            {t.appName}
          </h1>
        </div>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md sm:p-7">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-normal uppercase tracking-[0.16em] text-zinc-400">
              {t.yourName}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              placeholder={t.namePlaceholder}
              className="w-full rounded-2xl border border-white/15 bg-[#070708]/90 px-4 py-3 text-lg font-normal text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/60 focus:ring-2 focus:ring-white/15"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-3.5 text-lg font-normal tracking-wide text-zinc-950 transition hover:bg-white active:scale-[0.99] disabled:opacity-60"
          >
            <Plus className="h-5 w-5" />
            {creating ? t.creating : t.createRoom}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 text-sm font-normal text-zinc-500">{t.orJoin}</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleJoin} className="flex gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value).slice(0, 4))}
            placeholder={t.roomCodePlaceholder}
            maxLength={4}
            className="w-full rounded-2xl border border-white/15 bg-[#070708]/90 px-4 py-3 text-center text-xl font-normal uppercase tracking-[0.28em] text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/60 focus:ring-2 focus:ring-white/15"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/[0.1] px-5 py-3 text-base font-normal text-zinc-50 transition hover:bg-white/[0.18] active:scale-95"
          >
            {t.joinRoom}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {error && (
          <p className="rounded-xl border border-white/25 bg-white/[0.07] px-3 py-2 text-center text-sm font-normal text-zinc-200">
            {error}
          </p>
        )}

        <div className="border-t border-white/10 pt-4">
          <Link
            href="/local"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-left transition hover:border-white/30 hover:bg-white/[0.09]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-zinc-200">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-normal text-zinc-50">{t.localModeButton}</p>
                <p className="text-sm text-zinc-400">{t.localModeSubtitle}</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
          </Link>
        </div>
      </div>

      {/* Rules strip */}
      <div className="w-full rounded-3xl border border-white/10 bg-[#0d0d0f]/75 p-5 backdrop-blur-md">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-normal uppercase tracking-[0.16em] text-zinc-300">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-zinc-200" />
          {t.rulesTitle}
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {t.rules.map((rule, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3 text-sm text-zinc-300"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-xs font-normal text-zinc-200">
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
