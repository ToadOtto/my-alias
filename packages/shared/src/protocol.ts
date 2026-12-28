import type { PublicRoomState, RoomSettings, WordStatus } from "./types.js";

export type ClientMessage =
  | { type: "join"; name: string; sessionToken?: string }
  | { type: "select_team"; teamId: string }
  | { type: "add_team" }
  | { type: "remove_team"; teamId: string }
  | { type: "rename_team"; teamId: string; name: string }
  | { type: "kick_player"; playerId: string }
  | { type: "update_settings"; settings: Partial<RoomSettings> }
  | { type: "start_game" }
  | { type: "start_turn" }
  | { type: "word_action"; wordId: number; status: WordStatus }
  | { type: "toggle_review_word"; index: number }
  | { type: "confirm_turn" }
  | { type: "play_again" }
  | { type: "ping"; clientTime: number };

export type ServerMessage =
  | { type: "session_assigned"; playerId: string; sessionToken: string }
  | { type: "room_state"; state: PublicRoomState; serverNow: number }
  | { type: "error"; code: string; message: string }
  | { type: "pong"; clientTime: number; serverNow: number };
