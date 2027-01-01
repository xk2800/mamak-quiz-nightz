import type { PublicPlayer } from "../shared/protocol";

const ORD = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
};

/**
 * One line for a player's phone saying where they stand, like
 * "2nd, 200 behind Aina" or "Leading by 300". Players on the same score share a place.
 */
export function placeLine(players: PublicPlayer[], me: string): string {
  const self = players.find((p) => p.id === me);
  if (!self || players.length < 2) return "";
  if (players.every((p) => p.score === self.score)) return "Everyone is level";
  const place = players.filter((p) => p.score > self.score).length + 1;
  const others = players.filter((p) => p.id !== me);
  const best = Math.max(...others.map((p) => p.score));
  if (self.score > best) return `Leading by ${self.score - best}`;
  if (self.score === best) return `Joint 1st with ${others.filter((p) => p.score === best).map((p) => p.name).join(", ")}`;
  const ahead = players.filter((p) => p.score > self.score).sort((a, b) => a.score - b.score)[0];
  const tied = players.some((p) => p.id !== me && p.score === self.score);
  return `${tied ? "Joint " : ""}${ORD(place)}, ${ahead.score - self.score} behind ${ahead.name}`;
}
