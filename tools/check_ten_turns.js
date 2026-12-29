"use strict";

// Run with node tools/check_ten_turns.js. Use the same rules as the browser.
const assert = require("node:assert/strict");
const { fresh, actions, apply, ai, specs, at, dist, water, cap } = require("../dist/ten-turns.js");
const end = { kind: "end" };
const move = (unit, to) => ({ kind: "move", id: unit.id, to });
const attack = (unit, to) => ({ kind: "attack", id: unit.id, to });
const buy = (type, to) => ({ kind: "buy", type, to });
const accepts = (options, a) => options.some(b =>
  b.kind === a.kind && b.to === a.to && (a.kind === "buy" ? b.type === a.type : b.id === a.id));

function play(g, a) {
  const ap = g.ap;
  if (a.kind !== "end") assert.ok(accepts(actions(g), a), JSON.stringify(a));
  const event = apply(g, a);
  assert.ok(event, JSON.stringify(a));
  if (a.kind !== "end") assert.equal(g.ap, ap - 1);
  return event;
}
function reject(g, a) {
  const before = JSON.stringify(g);
  if (a.kind !== "end") assert.ok(!accepts(actions(g), a), JSON.stringify(a));
  assert.equal(apply(g, a), null);
  assert.equal(JSON.stringify(g), before);
}
function arena(hard = false) {
  const g = fresh(hard);
  g.units = g.units.filter(u => u.type === 3);
  return g;
}
function place(g, side, type, p) {
  const u = { id: g.serial++, side, type, p,
    hp: specs[type].hp, moved: false, attacked: false };
  g.units.push(u);
  return u;
}
function frozen(g) {
  assert.deepEqual(actions(g), []);
  reject(g, end);
  reject(g, buy(0, 42));
  assert.notEqual(g.state, "playing");
}

// Initial positions, blocked cells, turn ownership and the shared three-action budget.
{
  const g = fresh();
  assert.deepEqual([g.turn, g.side, g.ap, g.state], [1, 0, 3, "playing"]);
  assert.deepEqual(g.gold, [4, 4]);
  assert.deepEqual(g.mines.map(m => [m.p, m.owner]), [[22, -1], [26, -1]]);
  assert.deepEqual(water, [21, 23, 25, 27]);
  assert.equal(dist(6, 7), 7);
  assert.equal(dist(0, 48), 12);
  assert.equal(at(g, 43).side, 0);
  assert.equal(at(g, 5).side, 1);
  assert.ok(specs[1].range > specs[0].range && specs[2].speed > specs[0].speed);
}
{
  const g = arena();
  const a = place(g, 0, 0, 28), b = place(g, 0, 1, 30), c = place(g, 0, 2, 32);
  const enemy = place(g, 1, 0, 15);
  reject(g, move(enemy, 16));
  reject(g, move(a, 21));
  reject(g, move(a, -1));
  reject(g, move(a, 49));
  reject(g, move(a, 30));
  reject(g, move(a, 0));
  reject(g, move(at(g, 43), 42));
  play(g, move(a, 29));
  reject(g, move(a, 28));
  reject(g, move(b, 29));
  reject(g, attack(b, 29));
  play(g, move(b, 31));
  play(g, move(c, 33));
  assert.deepEqual([g.side, g.ap, g.turn], [0, 0, 1]);
  assert.deepEqual(actions(g), []);
  reject(g, buy(0, 42));
  play(g, end);
  assert.deepEqual([g.side, g.ap, g.turn], [1, 2, 1]);
  play(g, end);
  assert.deepEqual([g.side, g.ap, g.turn], [0, 3, 2]);
  play(g, move(a, 28));
}

// A survivor can be hit only once by a particular unit per turn.
{
  const g = arena();
  const archer = place(g, 0, 1, 36), guard = place(g, 1, 0, 15);
  reject(g, attack(archer, 5));
  play(g, move(archer, 29));
  assert.equal(play(g, attack(archer, 15)).counter, 0);
  assert.ok(guard.hp > 0 && guard.hp < specs[0].hp);
  reject(g, attack(archer, 15));
  play(g, end);
  play(g, end);
  guard.hp = 1;
  play(g, attack(archer, 15));
  assert.ok(!at(g, 15));
  assert.ok(!g.units.some(u => u.id === guard.id));
  reject(g, attack(archer, 15));
}

// Exact price, correct faction, castle adjacency and delayed activation.
for (const side of [0, 1]) {
  for (const type of [0, 1, 2]) {
    const g = arena();
    if (side) play(g, end);
    const to = side ? 6 : 42, other = g.gold[1 - side];
    g.gold[side] = specs[type].price - 1;
    reject(g, buy(type, to));
    g.gold[side]++;
    reject(g, buy(type, 24));
    reject(g, buy(type, side ? 42 : 6));
    play(g, buy(type, to));
    const recruit = at(g, to);
    assert.deepEqual([recruit.side, recruit.type, recruit.hp], [side, type, specs[type].hp]);
    assert.equal(g.gold[side], 0);
    assert.equal(g.gold[1 - side], other);
    assert.ok(recruit.moved && recruit.attacked);
    assert.ok(!actions(g).some(a => a.id === recruit.id));
    play(g, end);
    play(g, end);
    g.gold[side] = specs[0].price;
    reject(g, buy(0, to));
    play(g, move(recruit, side ? 13 : 35));
  }
}

// Friendly soldiers can be passed but never stacked. An enemy blocks this bridge.
{
  const g = arena();
  const rider = place(g, 0, 2, 29), blocker = place(g, 1, 0, 22);
  reject(g, move(rider, 15));
  blocker.side = 0;
  reject(g, move(rider, 22));
  const e = play(g, move(rider, 15));
  assert.deepEqual(e.path, [22, 15]);
  assert.equal(g.mines[0].owner, -1);
}

// Capture both mines, collect once, leave one open for an enemy takeover.
{
  const g = arena(true);
  const left = place(g, 0, 0, 29), right = place(g, 0, 2, 33);
  const red = place(g, 1, 0, 15);
  reject(g, buy(0, 19));
  assert.ok(play(g, move(left, 22)).captured);
  assert.ok(play(g, move(right, 26)).captured);
  assert.deepEqual(g.taken, [2, 0]);
  assert.deepEqual(g.gold, [4, 4]);
  assert.ok(accepts(actions(g), buy(0, 29)));
  assert.equal(play(g, end).pay, 0);
  assert.deepEqual(g.gold, [4, 4]);
  reject(g, buy(0, 29));
  assert.equal(play(g, end).pay, 6);
  assert.deepEqual(g.gold, [10, 4]);
  play(g, move(left, 29));
  assert.equal(g.mines[0].owner, 0);
  assert.equal(play(g, end).pay, 2);
  play(g, move(red, 22));
  assert.deepEqual(g.mines.map(m => m.owner), [1, 0]);
  assert.deepEqual(g.taken, [2, 1]);
  play(g, buy(0, 15));
  reject(g, buy(0, 6));  // enough money, but only one hire per turn
  assert.equal(play(g, end).pay, 4);
  assert.equal(play(g, end).pay, 4);
  assert.deepEqual(g.gold, [14, 7]);
}
{
  const g = arena();
  g.gold[0] = 99;
  for (let i = 0; i < cap; i++) place(g, 0, 0, 28 + i);
  reject(g, buy(0, 42));
  assert.ok(!actions(g).some(a => a.kind === "buy"));
}

// Check the three distinct matchups and their surviving targets' counterfire.
assert.deepEqual(specs.slice(0, 3).map(u => u.vs), [2, 0, 1]);
for (const type of [0, 1, 2]) {
  const g = arena();
  const u = place(g, 0, type, 15), v = place(g, 1, specs[type].vs, 16);
  const expected = Math.min(v.hp, specs[type].damage + 2);
  const hit = play(g, attack(u, v.p));
  assert.equal(hit.damage, expected);
  assert.equal(hit.counter, hit.kill ? 0 : 1);
}

// Counterfire can kill the attacker, never a unit that already scored a lethal hit.
for (const type of [0, 1, 2]) {
  const g = arena();
  const u = place(g, 0, type, 15), v = place(g, 1, specs[type].vs, 16);
  v.hp = 1;
  const hit = play(g, attack(u, v.p));
  assert.ok(hit.advantage && hit.kill);
  assert.equal(hit.counter, 0);
  assert.deepEqual(g.kills, [1, 0]);
  assert.equal(u.hp, specs[type].hp);
}
{
  const g = arena();
  const u = place(g, 0, 2, 15), v = place(g, 1, 0, 16);
  u.hp = 2;
  const hit = play(g, attack(u, v.p));
  assert.ok(hit.fallen && !hit.kill);
  assert.equal(hit.counter, 2);
  assert.ok(!at(g, 15));
  assert.deepEqual(g.kills, [0, 1]);
}

// A lethal hit still wins on the last action of round ten for either player.
for (const side of [0, 1]) {
  const g = arena(), target = side ? 43 : 5;
  g.turn = 10;
  g.side = side;
  g.ap = 1;
  at(g, target).hp = 4;
  const u = place(g, side, 0, side ? 36 : 12);
  play(g, attack(u, target));
  assert.equal(g.state, side ? "lost" : "won");
  assert.ok(!at(g, target));
  frozen(g);
}
for (const hard of [false, true]) {
  const g = fresh(hard);
  assert.equal(at(g, 43).hp, 11);
  assert.equal(at(g, 5).hp, 11);
  for (let n = 0; n < 20; n++) {
    assert.equal(g.state, "playing");
    assert.equal(g.turn, Math.floor(n / 2) + 1);
    assert.equal(g.side, n % 2);
    assert.equal(g.ap, g.side && !hard ? 2 : 3);
    play(g, end);
  }
  assert.equal(g.turn, 10);
  assert.equal(g.state, "timeout");
  assert.deepEqual(g.gold, [22, 22]);
  frozen(g);
}

// Win from the actual starting position against each AI. Take the west mine,
// approach via the center bridge, then use the shield as relief if the rider falls.
for (const hard of [false, true]) {
  const g = fresh(hard), shield = at(g, 36), rider = at(g, 37);
  function round(...orders) {
    for (const a of orders) play(g, a);
    if (g.state !== "playing") return;
    play(g, end);
    while (g.side && g.state === "playing") play(g, ai(g));
  }
  round(move(shield, 22), move(rider, 24), buy(1, 15));
  round(move(rider, 3), attack(rider, 4), move(shield, 8));
  round(move(rider, 4), attack(rider, 5), move(shield, 2));
  if (at(g, 4)) round(attack(rider, 5));
  else round(attack(shield, 3), move(shield, 4));
  round(attack(at(g, 4), 5));
  round(attack(at(g, 4), 5));
  assert.equal(g.state, "won");
  frozen(g);
}

// Play complete matches. Compare the built-in AI with a pass and seeded legal moves.
function simulate(policy, seed, hard) {
  const g = fresh(hard);
  for (let i = 0; g.state === "playing"; i++) {
    assert.ok(i < 80, "at most 20 sides × (three commands + end)");
    const options = actions(g);
    let a;
    if (g.side || policy === "mirror") a = ai(g);
    else if (!options.length || policy === "idle") a = end;
    else {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      a = options[Math.floor(seed / 4294967296 * options.length)];
    }
    play(g, a);
    assert.ok(g.ap >= 0 && g.ap <= 3 && g.turn <= 10);
    assert.ok(g.gold.every(n => Number.isInteger(n) && n >= 0));
    assert.equal(new Set(g.units.map(u => u.id)).size, g.units.length);
    assert.equal(new Set(g.units.map(u => u.p)).size, g.units.length);
    for (const u of g.units) {
      assert.ok(u.hp > 0 && u.hp <= specs[u.type].hp);
      assert.ok(u.p >= 0 && u.p < 49 && !water.includes(u.p));
    }
  }
  frozen(g);
  assert.ok(["won", "lost", "timeout"].includes(g.state));
  if (g.state === "timeout") assert.equal(g.turn, 10);
  return g;
}
const results = [];
for (const hard of [false, true]) for (const policy of ["idle", "mirror", "random"]) {
  const row = { hard, policy, won: 0, lost: 0, timeout: 0 };
  const games = policy === "random" ? 24 : 1;
  let turns = 0;
  for (let seed = 1; seed <= games; seed++) {
    const g = simulate(policy, 1627 * seed, hard);
    row[g.state]++;
    turns += g.turn;
    if (policy === "idle") assert.equal(g.state, "lost");
  }
  results.push({ ...row, meanTurns: +(turns / games).toFixed(1) });
}
console.table(results);
console.log("Ten Turns passed.");
