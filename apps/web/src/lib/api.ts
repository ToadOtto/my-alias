import type { RoomInfo, WordCounts } from "@alias/shared";

const DEFAULT_WORKER_URL = "http://127.0.0.1:8787";

export function getWorkerHttpUrl(): string {
  const raw = process.env.NEXT_PUBLIC_WORKER_URL || DEFAULT_WORKER_URL;
  return raw.replace(/\/+$/, "");
}

export function getRoomWsUrl(code: string): string {
  const httpUrl = getWorkerHttpUrl();
  const wsBase = httpUrl.replace(/^http/i, "ws");
  return `${wsBase}/api/rooms/${encodeURIComponent(code)}/ws`;
}

export async function fetchHealth(): Promise<{ ok: boolean; words: WordCounts } | null> {
  try {
    const res = await fetch(`${getWorkerHttpUrl()}/api/health`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as { ok: boolean; words: WordCounts };
  } catch {
    return null;
  }
}

export async function createRoom(): Promise<string> {
  const res = await fetch(`${getWorkerHttpUrl()}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as { code: string };
  return data.code;
}

export async function fetchRoomInfo(code: string): Promise<RoomInfo | null> {
  try {
    const res = await fetch(
      `${getWorkerHttpUrl()}/api/rooms/${encodeURIComponent(code)}/info`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    return (await res.json()) as RoomInfo;
  } catch {
    return null;
  }
}
