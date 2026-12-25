import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { decide } from "./main.ts";

const here = dirname(fileURLToPath(import.meta.url));

function valid(answer, size, ceiling, capacity) {
  if (answer === "pass") return true;
  if (!/^[1-9][0-9]*$/.test(answer)) return false;
  const bid = Number(answer);
  return bid > 3 * size && bid <= ceiling && size <= capacity;
}

test("every combination: valid, passes only where allowed, and bids", () => {
  let bids = 0;
  let total = 0;
  for (let size = 1; size <= 5; size++)
    for (let ceiling = 8; ceiling <= 28; ceiling++)
      for (let capacity = 0; capacity <= 24; capacity++)
        for (const seat of [1, 2])
          for (const order of [1, 15, 30]) {
            const a = decide(order, size, ceiling, capacity, seat);
            total++;
            assert.ok(valid(a, size, ceiling, capacity), `${order} ${size} ${ceiling} ${capacity} ${seat} -> ${a}`);
            if (ceiling <= 3 * size || size > capacity) assert.equal(a, "pass");
            if (a !== "pass") bids++;
          }
  assert.ok(bids > total / 3, `expected many bids, got ${bids}/${total}`);
});

test("deterministic: same inputs, same answers", () => {
  const run = () => {
    const out = [];
    for (let i = 0; i < 2000; i++)
      out.push(decide(1 + (i % 30), 1 + (i % 5), 8 + (i % 21), i % 25, 1 + (i % 2)));
    return out.join("\n");
  };
  assert.equal(run(), run());
});

test("program I/O: reads /input file, writes matching .out, byte-identical twice", () => {
  const input = "5\n1 1 8 24 1\n1 5 15 24 2\n30 3 28 3 2\n30 3 28 2 1\n15 2 20 10 2\n";
  const outputs = [];
  for (let k = 0; k < 2; k++) {
    const inDir = mkdtempSync(join(tmpdir(), "botarena-in-"));
    const outDir = mkdtempSync(join(tmpdir(), "botarena-out-"));
    writeFileSync(join(inDir, "case.in"), input);
    execFileSync(process.execPath, [join(here, "main.ts")], {
      env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
    });
    outputs.push(readFileSync(join(outDir, "case.out"), "utf8"));
  }
  assert.equal(outputs[0], outputs[1]);
  const lines = outputs[0].trimEnd().split("\n");
  assert.equal(lines.length, 5);
  assert.equal(lines[1], "pass"); // ceiling 15 = cost of size 5
  assert.equal(lines[3], "pass"); // size 3 > capacity 2
});

// --- Simulation vs simple baselines (seeded, deterministic) ---
function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const baselines = {
  "cost+1": (o, size, ceil, cap) => (size <= cap && ceil > 3 * size ? String(3 * size + 1) : "pass"),
  ceiling: (o, size, ceil, cap) => (size <= cap && ceil > 3 * size ? String(ceil) : "pass"),
  midpoint: (o, size, ceil, cap) =>
    size <= cap && ceil > 3 * size ? String(3 * size + Math.max(1, Math.floor((ceil - 3 * size) / 2))) : "pass",
  "size>=3-only": (o, size, ceil, cap) =>
    size >= 3 && size <= cap && ceil > 3 * size ? String(3 * size + 2) : "pass",
};

function playDuel(orders, mine, theirs, mySeat) {
  // Returns [myProfit, theirProfit]; lowest valid bid wins, seat 1 wins ties.
  let myCap = 24, theirCap = 24, myProfit = 0, theirProfit = 0;
  orders.forEach(({ size, ceiling }, i) => {
    const order = i + 1;
    const a = mine(order, size, ceiling, myCap, mySeat);
    const b = theirs(order, size, ceiling, theirCap, mySeat === 1 ? 2 : 1);
    const bidA = a === "pass" ? null : Number(a);
    const bidB = b === "pass" ? null : Number(b);
    let winner = null;
    if (bidA !== null && bidB !== null)
      winner = bidA < bidB ? "me" : bidB < bidA ? "them" : mySeat === 1 ? "me" : "them";
    else if (bidA !== null) winner = "me";
    else if (bidB !== null) winner = "them";
    if (winner === "me") { myCap -= size; myProfit += bidA - 3 * size; }
    if (winner === "them") { theirCap -= size; theirProfit += bidB - 3 * size; }
  });
  return [myProfit, theirProfit];
}

test("simulation vs baselines (200 duels each, seats swapped)", () => {
  for (const [name, base] of Object.entries(baselines)) {
    const rand = lcg(12345);
    let myTotal = 0, theirTotal = 0, wins = 0;
    for (let d = 0; d < 200; d++) {
      const orders = Array.from({ length: 30 }, () => ({
        size: 1 + Math.floor(rand() * 5),
        ceiling: 8 + Math.floor(rand() * 21),
      }));
      let mp = 0, tp = 0;
      for (const seat of [1, 2]) {
        const [a, b] = playDuel(orders, decide, base, seat);
        mp += a; tp += b;
      }
      myTotal += mp; theirTotal += tp;
      if (mp > tp) wins++;
    }
    console.log(`vs ${name}: avg profit me=${(myTotal / 200).toFixed(1)} them=${(theirTotal / 200).toFixed(1)} duel wins=${wins}/200`);
    assert.ok(myTotal > 0, `should profit vs ${name}`);
  }
});
