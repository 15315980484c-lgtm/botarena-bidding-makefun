// BotArena deterministic bidding strategy.
//
// Short note: a bid is only made when it can be valid (size fits the
// remaining capacity and the ceiling is above the 3-points-per-unit cost).
// The markup over cost is a fixed fraction of the room between cost and
// ceiling. That fraction rises when capacity is scarce relative to the
// orders still to come (be choosy, charge more for scarce units), falls
// late in the duel (unused capacity is worthless at the end), and is one
// point lower from seat 2, which loses ties and so must bid strictly
// lower to win. Very thin orders are passed early when capacity is scarce,
// preserving units for better-paying orders. Everything is a pure function
// of the five numbers on the line: no randomness, clock, or network.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): string {
  const cost = 3 * size;
  const room = ceiling - cost;
  if (size > capacity || room <= 0) return "pass";

  const ordersLeft = 31 - order; // including this order, 1..30
  // Expected remaining demand if average size is 3; >1 means capacity is
  // plentiful, <1 means it is scarce.
  const abundance = capacity / (3 * ordersLeft);
  const marginPerUnit = room / size;

  // Preserve scarce capacity: early on, skip orders paying barely above
  // cost per unit when we cannot serve everything anyway.
  if (order <= 20 && abundance < 0.45 && marginPerUnit < 1.2) return "pass";
  if (order <= 12 && abundance < 0.3 && marginPerUnit < 2) return "pass";

  // Markup fraction of the room: charge more when scarce, less when
  // capacity would otherwise go unused.
  let frac: number;
  if (abundance >= 1) frac = 0.3;
  else if (abundance >= 0.7) frac = 0.42;
  else if (abundance >= 0.45) frac = 0.55;
  else frac = 0.68;

  // Late orders: discount to actually spend remaining capacity.
  if (order >= 26) frac -= 0.12;
  else if (order >= 21) frac -= 0.06;

  // Large orders tie up more capacity, so ask a little more for them;
  // small orders are cheap to serve, so compete harder.
  if (size >= 4) frac += 0.05;
  else if (size === 1) frac -= 0.05;

  // Rich orders are worth winning even at a thinner share of the room.
  if (marginPerUnit >= 3) frac -= 0.08;

  let bid = cost + Math.max(1, Math.round(room * frac));
  // Seat 2 loses equal bids, so shave one point when there is room.
  if (seat === 2 && bid > cost + 1) bid -= 1;
  if (bid > ceiling) bid = ceiling;
  if (bid <= cost) bid = cost + 1;
  return String(bid);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const files = readdirSync(inputDir).filter((f) => f.endsWith(".in")).sort();
  if (files.length === 0) return;
  const name = files[0];
  const text = readFileSync(join(inputDir, name), "utf8");
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const n = Number(lines[0].trim());
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const parts = lines[i + 1].trim().split(/\s+/).map(Number);
    const [order, size, ceiling, capacity, seat] = parts;
    out.push(decide(order, size, ceiling, capacity, seat));
  }
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, name.replace(/\.in$/, ".out")), out.join("\n") + "\n");
}

if (process.argv[1] && process.argv[1].endsWith("main.ts")) {
  main();
}
