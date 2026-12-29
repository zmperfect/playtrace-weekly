"use strict";

// Run the reader's actual physics at its native tick rate, without a DOM.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../dist/sim-lab.js"), "utf8");
const {simModes, simInitial, simStep, simDemo, simResults} = vm.runInNewContext(
  source + "\n({simModes, simInitial, simStep, simDemo, simResults})"
);

function play(lab, control = t => simDemo(lab, t)) {
  const pair = [simInitial(lab, 0), simInitial(lab, 1)];
  for (let tick = 0; tick < simModes[lab].duration * 120; ++tick) {
    const input = control(tick / 120);
    for (const s of pair) simStep(lab, s, input, 1 / 120);
  }
  assert(pair.every(s => s.done));
  console.log(lab, simResults(lab, pair));
  return pair;
}

const [empty, loaded] = play("truck");
assert(empty.d < 125 && empty.d > 122 && loaded.d > 125);
assert(Math.abs(empty.x - 1.8) < 0.2 && Math.abs(loaded.x - 1.8) < 0.2);
assert(empty.d - empty.brakeAt < loaded.d - loaded.brakeAt);
const [calm, wind] = play("flight");
assert(calm.x === 0 && wind.x > 10 && wind.alt === 0);
const [left, corrected] = play("flight", t => ({left: t < 3.2}));
assert(Math.abs(corrected.x) < 2 && left.x < -10);
const [grip, slip] = play("mud");
assert(grip.d === 20 && slip.d === 20 && grip.t + 5 < slip.t);
const gentle = play("mud", () => ({left:true}));
const full = play("mud", () => ({right:true}));
assert(gentle.every(s => s.d === 20));
assert(full[0].d === 20 && full[1].d < 8 && full[1].slip > 0.7);
