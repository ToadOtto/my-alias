import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  type WordDifficulty,
  type WordLanguage,
} from "@alias/shared";
import { AliasRoom, type Env } from "./room.js";
import { fetchWordBatch, getWordCounts } from "./words.js";

export { AliasRoom };

function getAllowedOrigin(request: Request, env: Env): string {
  const origin = request.headers.get("Origin");
  if (!origin) return "*";

  const configured = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (configured.includes("*")) return origin;
  if (configured.includes(origin)) return origin;

  // Always allow localhost / 127.0.0.1 for local dev convenience
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return origin;
  }

  // Allow Vercel preview deployments if configured with *.vercel.app wildcard
  if (configured.some((pattern) => pattern === "https://*.vercel.app")) {
    if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
      return origin;
    }
  }

  return configured[0] ?? origin;
}

function corsHeaders(request: Request, env: Env): HeadersInit {
  return {
    "Access-Control-Allow-Origin": getAllowedOrigin(request, env),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function jsonResponse(
  data: unknown,
  request: Request,
  env: Env,
  status = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request, env),
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    // Health check + live word counts
    if (pathname === "/api/health" && request.method === "GET") {
      const words = await getWordCounts(env.DB);
      return jsonResponse({ ok: true, words, timestamp: new Date().toISOString() }, request, env);
    }

    // Fetch a batch of words for Local Pass-and-Play mode
    if (pathname === "/api/words" && (request.method === "GET" || request.method === "POST")) {
      let lang: WordLanguage = "ru";
      let difficulty: WordDifficulty = "all";
      let count = 150;
      const excludeIds = new Set<number>();

      if (request.method === "POST") {
        let body: {
          lang?: string;
          difficulty?: string;
          count?: number;
          excludeIds?: unknown;
        } = {};
        try {
          body = (await request.json()) as typeof body;
        } catch {
          body = {};
        }
        if (body.lang === "en" || body.lang === "ru") lang = body.lang;
        if (
          body.difficulty === "all" ||
          body.difficulty === "easy" ||
          body.difficulty === "medium" ||
          body.difficulty === "hard"
        ) {
          difficulty = body.difficulty;
        }
        if (typeof body.count === "number" && Number.isFinite(body.count)) {
          count = Math.max(10, Math.min(200, Math.round(body.count)));
        }
        if (Array.isArray(body.excludeIds)) {
          for (const id of body.excludeIds.slice(0, 5000)) {
            if (typeof id === "number" && Number.isFinite(id)) {
              excludeIds.add(Math.round(id));
            }
          }
        }
      } else {
        const qLang = url.searchParams.get("lang");
        const qDiff = url.searchParams.get("difficulty");
        const qCount = Number(url.searchParams.get("count"));
        if (qLang === "en" || qLang === "ru") lang = qLang;
        if (qDiff === "all" || qDiff === "easy" || qDiff === "medium" || qDiff === "hard") {
          difficulty = qDiff;
        }
        if (Number.isFinite(qCount) && qCount > 0) {
          count = Math.max(10, Math.min(200, Math.round(qCount)));
        }
      }

      const result = await fetchWordBatch(env.DB, lang, difficulty, excludeIds, count);
      return jsonResponse(result, request, env);
    }

    // Create a new room and initialize its Durable Object
    if (pathname === "/api/rooms" && request.method === "POST") {
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = generateRoomCode();
        const stub = env.ALIAS_ROOMS.getByName(code);
        const existing = await stub.getRoomInfo();
        if (!existing.exists || existing.playerCount === 0) {
          const info = await stub.initRoom(code);
          return jsonResponse({ code: info.code }, request, env, 201);
        }
      }
      return jsonResponse(
        { error: "COULD_NOT_ALLOCATE_ROOM", message: "Please retry creating a room" },
        request,
        env,
        503
      );
    }

    // Match /api/rooms/:code/info
    const infoMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/info$/);
    if (infoMatch && request.method === "GET") {
      const code = normalizeRoomCode(infoMatch[1]);
      if (!isValidRoomCode(code)) {
        return jsonResponse({ error: "INVALID_CODE", message: "Invalid room code" }, request, env, 400);
      }
      const stub = env.ALIAS_ROOMS.getByName(code);
      const info = await stub.getRoomInfo();
      return jsonResponse({ ...info, code }, request, env);
    }

    // Match /api/rooms/:code/ws
    const wsMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/ws$/);
    if (wsMatch) {
      const code = normalizeRoomCode(wsMatch[1]);
      if (!isValidRoomCode(code)) {
        return jsonResponse({ error: "INVALID_CODE", message: "Invalid room code" }, request, env, 400);
      }
      const stub = env.ALIAS_ROOMS.getByName(code);
      const forwardUrl = new URL(request.url);
      forwardUrl.searchParams.set("code", code);
      return stub.fetch(new Request(forwardUrl.toString(), request));
    }

    return jsonResponse({ error: "NOT_FOUND", message: "Route not found" }, request, env, 404);
  },
} satisfies ExportedHandler<Env>;
