"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../dist/mud-race.js"), "utf8");
const race = vm.runInNewContext(source + "\nmudRace", {}, {filename: "mud-race.js"});
const dt = 1 / 120;

function session() {
  const s = race.initial(), events = [];
  const emit = (name, box) => events.push({name, box});
  const step = () => race.tick(s, dt, emit);
  function until(test) {
    for (let i = 0; i < 5 / dt && !test(); i++) step();
    assert.ok(test(), "Timed out in " + s.phase + " at " + s.t);
  }
  function fire(target = (s.gate.lo + s.gate.hi) / 2) {
    race.press(s);
    until(() => s.charge >= target);
    race.release(s, emit);
  }
  return {s, events, step, until, fire, release: () => race.release(s, emit)};
}

{
  const {s, fire, until} = session();
  fire(0.1);
  assert.equal(s.phase, "pit");
  assert.equal(s.hitType, "miss");
  assert.ok(s.lock > 0 && s.charge === 0 && s.x === 0);
  fire(0.35);
  assert.equal(s.phase, "bite");
  until(() => s.phase === "run");
  assert.equal(s.hitType, "normal");
  assert.equal(s.combo, 0);
  assert.ok(s.v > 0);
}

{
  const {s, step, until, release, fire} = session();
  race.press(s);
  until(() => s.phase === "stuck");
  until(() => s.lock === 0);
  step();
  assert.ok(s.held && s.phase === "stuck" && s.charge === 0);
  release();
  assert.equal(s.phase, "pit");
  fire();
  assert.equal(s.power, 1);
}

{
  const {s, events, fire, until, step} = session();
  for (let n = 1; n <= 3; n++) {
    fire();
    assert.equal(s.combo, n);
    assert.equal(s.power, n === 3 ? 2 : 1);
    const start = s.t, x = s.x;
    until(() => s.phase !== "bite");
    assert.ok(Math.abs(s.t - start - 0.060) <= dt);
    assert.ok(s.air && s.x === x && s.phase === "run");
    assert.equal(s.hitType, n === 3 ? "turbo" : "perfect");
    race.press(s); // Hold in flight through arrival in the next pit.
    until(() => s.phase === "pit");
    assert.equal(s.lap, n);
    assert.ok(s.held && s.charge === 0);
    step();
    assert.ok(s.charge > 0);
  }
  const hits = events.filter(e => e.name === "crate").map(e => e.box);
  assert.ok(hits.length > 0 && new Set(hits).size === hits.length);
  assert.equal(s.crates, hits.reduce((total, b) => total + b.count, 0));
  assert.equal(s.points, 1800 + 100 * s.crates);
}

{
  const {s, events, step, release} = session();
  for (let frame = 0; frame < 90 / dt; frame++) {
    assert.notEqual(s.phase, "end");
    if (s.phase === "pit" && race.green(s)) release();
    else if (!s.held) race.press(s);
    const x = s.x, score = race.score(s);
    step();
    assert.ok(s.x >= x && race.score(s) >= score);
    assert.ok([s.x, s.y, s.v, s.vy, s.pitch, s.charge, s.spin].every(Number.isFinite));
  }
  assert.equal(s.phase, "end");
  assert.equal(s.t, 90);
  assert.ok(s.lap > 20 && s.maxCombo >= s.lap && !s.held);
  const final = JSON.stringify(s);
  race.press(s);
  step();
  assert.equal(JSON.stringify(s), final);
  assert.equal(events.filter(e => e.name === "finish").length, 1);
  const fresh = race.initial();
  assert.ok(fresh.phase === "pit" && fresh.t === 0 && fresh.lap === 0 && race.score(fresh) === 0);
  race.press(fresh);
  assert.ok(fresh.held && !s.held);
  console.log("Mud race passed:", s.lap, "laps,", s.crates, "crates,", race.score(s), "points");
}
