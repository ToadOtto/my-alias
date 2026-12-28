import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from "@alias/shared";
import { AliasRoom, type Env } from "./room.js";
import { getWordCounts } from "./words.js";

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
