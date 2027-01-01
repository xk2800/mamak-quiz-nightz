// Messages between the browser and the Bun server.

import type { Level } from "./questions";

export type Role = "host" | "tv" | "player";

export interface PublicPlayer {
  id: string;
  name: string;
  score: number;
  sips: number;
  connected: boolean;
  /** true for players the host added by hand (no phone). */
  manual: boolean;
}

export type Phase = "lobby" | "countdown" | "playing";

export interface RoomState {
  code: string;
  /** lobby: players join and read the rules. countdown: the start countdown is running. playing: the board is live. */
  phase: Phase;
  /** While phase is countdown: milliseconds left when this state was sent, and the total length chosen. */
  countdown: null | { msLeft: number; seconds: number };
  level: Level;
  /** Which question set of that level, numbered from 1. */
  set: number;
  players: PublicPlayer[];
  used: Record<string, true>;
  current: null | {
    k: string;
    revealed: boolean;
    /** buzzing is open to players who aren't locked out */
    buzzOpen: boolean;
    /** the player whose buzz is being judged */
    buzzer: string | null;
    /** players who already answered wrong on this question */
    lockedOut: string[];
  };
  hostConnected: boolean;
  /** The latest wrong answer, so the TV and that player's phone can say "take your sips". */
  penalty: null | { id: number; playerId: string; sips: number };
}

export type ClientMsg =
  | { t: "create"; level?: Level; set?: number }
  | { t: "join"; code: string; role: Role; token?: string; name?: string }
  | { t: "buzz" }
  // host only
  | { t: "open"; k: string }
  | { t: "reveal" }
  | { t: "judge"; correct: boolean }
  | { t: "reopenBuzz" }
  | { t: "close"; used: boolean }
  | { t: "score"; playerId: string; delta: number }
  | { t: "sips"; playerId: string; delta: number }
  | { t: "addPlayer"; name: string }
  | { t: "removePlayer"; playerId: string }
  | { t: "level"; level: Level; set?: number }
  | { t: "reset" }
  | { t: "start"; seconds: number }
  | { t: "lobby" };

export type ServerMsg =
  | { t: "created"; code: string; token: string }
  | { t: "joined"; role: Role; code: string; token: string; playerId?: string }
  | { t: "state"; state: RoomState }
  | { t: "error"; code: "no_room" | "bad_token" | "room_full" | "bad_name" | "bad_msg"; message: string };

export const MAX_PLAYERS = 12;
export const NAME_MAX = 20;
/** Start countdown limits, in seconds. 0 starts straight away. */
export const COUNTDOWN_MAX = 300;
export const COUNTDOWN_DEFAULT = 10;
