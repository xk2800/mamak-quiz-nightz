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

export type Phase = "lobby" | "countdown" | "playing" | "over";

export interface RoomState {
  code: string;
  /**
   * lobby: players join and read the rules. countdown: a short 3-2-1 before the game.
   * playing: the board is live and the game clock runs. over: time's up, final scores.
   */
  phase: Phase;
  /** While phase is countdown: milliseconds left on the 3-2-1 when this state was sent. */
  countdown: null | { msLeft: number; seconds: number };
  /** The game clock while playing or over: milliseconds of game time left when this state was sent. */
  clock: null | { msLeft: number; totalMs: number; paused: boolean };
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
    /** the player the host marked right, if any (a plain reveal leaves this null) */
    rightBy: string | null;
    /** players who buzzed while someone else was answering, in the order they buzzed */
    queue: string[];
  };
  hostConnected: boolean;
  /**
   * TV sound, set from the host laptop: on or off, and a volume from 0 to 1.
   * tvs and tvReady count the TV screens open and how many of them can play sound.
   * test goes up by one each time the host presses Test TV sound.
   */
  sound: { on: boolean; volume: number; tvs: number; tvReady: number; test: number };
  /**
   * The last Right or Wrong the host can still take back, or null.
   * undone goes up by one each time the host presses Undo, so screens can skip
   * buzz sounds and vibrations that only come from putting things back.
   */
  lastJudge: null | { playerId: string; correct: boolean; points: number; sips: number; timedOut: boolean };
  undone: number;
  /** Whether players' phones show the open question, or only its category and points. Set by the host. */
  phoneQuestions: boolean;
  /** The latest wrong answer, so the TV and that player's phone can say "take your sips". */
  penalty: null | { id: number; playerId: string; sips: number; timedOut: boolean };
  /** A question set someone made, when the host picked one instead of a built-in set. */
  custom: null | { code: string; name: string; rev: string };
  /** Seconds a player gets to answer after their buzz, set by the host. 0 means no limit. */
  answerSecs: number;
  /** The answering player's time, or null when nobody is on the clock. */
  turn: null | { playerId: string; msLeft: number; totalMs: number; paused: boolean };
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
  | { t: "start"; minutes: number }
  | { t: "pause" }
  | { t: "resume" }
  | { t: "addTime"; minutes: number }
  | { t: "end" }
  | { t: "sound"; on?: boolean; volume?: number }
  | { t: "phoneQuestions"; on: boolean }
  | { t: "undo" }
  | { t: "answerTime"; secs: number }
  | { t: "useSet"; code: string }
  | { t: "moreTime"; secs: number }
  | { t: "soundTest" }
  // tv only: whether this screen's browser is allowed to play sound
  | { t: "tvAudio"; ready: boolean }
  | { t: "lobby" };

export type ServerMsg =
  | { t: "created"; code: string; token: string }
  | { t: "joined"; role: Role; code: string; token: string; playerId?: string }
  | { t: "state"; state: RoomState }
  | { t: "error"; code: "no_room" | "bad_token" | "room_full" | "bad_name" | "bad_msg" | "no_set"; message: string };

export const MAX_PLAYERS = 12;
export const NAME_MAX = 20;
/** Game length the host can choose, in minutes. */
export const GAME_MINUTES_MAX = 180;
export const GAME_MINUTES_DEFAULT = 30;
/** Answer time choices for the host, in seconds. 0 means no limit. */
export const ANSWER_SECS_CHOICES = [0, 5, 10, 15, 20, 30] as const;
export const ANSWER_SECS_DEFAULT = 10;
export const ANSWER_SECS_MAX = 60;
/** The 3-2-1 before the game clock starts, in seconds. */
export const INTRO_SECONDS = 3;
