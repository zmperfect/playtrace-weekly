"use strict";

const assert = require("node:assert/strict");
const {fresh, tap, bomb, step, center, tileIds, price, duration, work, road, range} = require("../dist/break-guard.js");

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
}
const hz = 60, dt = 1 / hz;
const slots = (g, kind) => tileIds.filter(i => g.tiles[i].kind === kind);
const towers = g => slots(g, "tower");
const workers = g => towers(g).filter(i => g.tiles[i].target != null);
const available = g => towers(g).filter(i => g.tiles[i].target == null);
const unopened = g => slots(g, "crate").filter(i => !g.tiles[i].left);

function advance(g, seconds) {
  for (let i=0; i<Math.ceil(seconds*hz); i++) step(g,dt);
}
function fixture() {
  const g = fresh(random(34));
  // No unscheduled spawns, drops or kills in isolated transaction tests.
  g.nextSpawn = g.nextDrop = Infinity;
  g.enemies = [];
  return g;
}
function enemyAt(g, d) { return {...g.enemies[0],...road(d),d}; }

// Tapping the path, waiting, or touching the bomb cannot start or spend a run.
{
  const g = fresh(random(3)), initial = JSON.stringify(g);
  tap(g,7);
  bomb(g);
  step(g,dt);
  assert.equal(g.status,"ready");
  assert.equal(JSON.stringify(g),initial);
  const [i,j] = slots(g,"free");
  g.gold = price;
  tap(g,i);
  assert.equal(g.status,"running");
  assert.equal(g.tiles[i].level,1);
  assert.equal(g.gold,0);
  assert.equal(g.events.at(-1).kind,"build");
  tap(g,j);
  assert.equal(g.gold,0);
  assert.equal(g.tiles[j].kind,"free");
  assert.equal(g.events.at(-1).kind,"hint");
  step(g,dt);
  assert.ok(g.time>0);
}

// A busy tower stops shooting at an enemy in reach. Either end of the
// assignment can be tapped to abandon it. Tile zero is a valid target.
for (const cancelAt of ["crate","tower"]) {
  const g = fresh(random(7)), [a,b] = unopened(g), [i] = towers(g);
  const e = enemyAt(g,center(i).x/60);
  e.speed = 0;
  g.enemies = [e];
  g.nextSpawn = Infinity;
  const gold = g.gold;
  tap(g,a);
  assert.equal(g.status,"running");
  assert.equal(g.tiles[i].target,a);
  assert.equal(g.tiles[a].left,work);
  tap(g,b);
  assert.equal(g.events.at(-1).kind,"hint");
  assert.equal(g.tiles[i].target,a);
  advance(g,work/2);
  assert.ok(g.tiles[a].left>0 && g.tiles[a].left<work);
  assert.equal(e.hp,e.max);
  assert.ok(g.events.some(event=>event.kind==="shot" && event.busy));
  tap(g,cancelAt==="crate" ? a : i);
  assert.equal(g.events.at(-1).kind,"cancel");
  assert.equal(g.tiles[i].target,undefined);
  assert.equal(g.tiles[a].left,0);
  assert.equal(g.gold,gold);
  advance(g,work+1);
  assert.ok(e.hp<e.max);
  assert.equal(g.opened,0);
  assert.equal(g.tiles[a].kind,"crate");
}

// A second worker picks a different crate. The closer available tower gets
// the first one, and cancelling one job leaves the other worker alone.
{
  const g = fixture(), [a,b] = unopened(g);
  g.gold = price;
  tap(g,slots(g,"free")[0]);
  const distance = i => Math.hypot(center(i).x-center(a).x,center(i).y-center(a).y);
  tap(g,a);
  const [first] = workers(g);
  assert.equal(distance(first),Math.min(...towers(g).map(distance)));
  tap(g,b);
  assert.equal(workers(g).length,2);
  tap(g,a);
  assert.deepEqual(workers(g).map(i=>g.tiles[i].target),[b]);
  advance(g,work+dt);
  assert.equal(g.opened,1);
  assert.equal(g.tiles[a].kind,"crate");
  assert.notEqual(g.tiles[b].kind,"crate");
}

// Exercise each reward independently of the bag composition and payout sizes.
for (const item of ["tower","bomb","gold"]) {
  const g = fixture(), [i] = unopened(g);
  g.loot = [item];
  const before = {gold:g.gold, bombs:g.bombs};
  tap(g,i);
  advance(g,work+dt);
  assert.equal(g.opened,1);
  assert.equal(g.tiles[i].kind,item==="tower" ? "tower" : "free");
  if (item==="tower") assert.equal(g.tiles[i].level,1);
  assert.equal(g.bombs>before.bombs,item==="bomb");
  assert.ok(g.gold>=before.gold);
  if (item==="gold") assert.ok(g.gold>before.gold);
  assert.deepEqual(workers(g),[]);
  advance(g,work+dt);
  assert.equal(g.opened,1);
  assert.equal(g.events.filter(e=>e.kind==="loot").length,1);
}

// Build and combine up to the cap using taps. Destination, not source, survives.
{
  const g = fixture(), [start] = towers(g);
  tap(g,start);
  assert.equal(g.selected,start);
  tap(g,start);
  assert.equal(g.selected,null);
  function build(level) {
    if (level===1) {
      const [i] = slots(g,"free");
      g.gold = price;
      tap(g,i);
      assert.equal(g.tiles[i].level,1);
      return i;
    }
    const a = build(level-1), b = build(level-1), merged = g.merged;
    tap(g,a);
    tap(g,b);
    assert.equal(g.selected,null);
    assert.equal(g.tiles[a].kind,"free");
    assert.equal(g.tiles[b].level,level);
    assert.equal(g.merged,merged+1);
    return b;
  }
  const upgraded = build(2);
  tap(g,start);
  tap(g,upgraded);
  assert.equal(g.selected,upgraded);
  assert.equal(g.tiles[start].level,1);
  assert.equal(g.tiles[upgraded].level,2);
  tap(g,upgraded);
  const max = build(4);
  tap(g,max);
  assert.equal(g.selected,null);
  assert.equal(g.tiles[max].level,4);
  assert.equal(g.events.at(-1).kind,"hint");
}

// A crate refill may occupy free ground only, never an ongoing build or worker.
{
  const g = fixture();
  const [a] = unopened(g), [i] = towers(g), free = slots(g,"free");
  tap(g,a);
  g.nextDrop = dt;
  step(g,dt);
  assert.ok(free.some(n=>g.tiles[n].kind==="crate"));
  assert.equal(g.tiles[i].target,a);
  assert.ok(g.tiles[a].left>0 && g.tiles[a].left<work);
  assert.ok(slots(g,"free").length>0);
}

// The tower prefers the leading enemy. High-tier splash hurts a nearby
// follower, while the basic cannon can only hit the primary target.
for (const level of [1,4]) {
  const g = fresh(random(3)), [i] = towers(g);
  tap(g,i);
  g.tiles[i].level = level;
  const d = center(i).x / 60;
  const back = enemyAt(g,d), front = enemyAt(g,d+.12);
  g.enemies = [back,front];
  step(g,dt);
  assert.ok(front.hp<front.max);
  assert.equal(back.hp<back.max,level===4);
}

// New arrivals after detonation are not included. Enemies already at the gate
// must be frozen and resolved first; a second tap during the chain is free.
{
  const g = fresh(random(11));
  const [i] = towers(g), life = g.life;
  g.tiles[i].cool = Infinity;
  g.nextSpawn = Infinity;
  tap(g,i);
  g.bombs = 2;
  const extra = enemyAt(g,0);
  const line = [3,22.499,13].map(d=>enemyAt(g,d));
  g.enemies = line.slice();
  bomb(g);
  assert.equal(g.spent,1);
  assert.equal(g.bombs,1);
  assert.equal(g.selected,null);
  assert.ok(line[1].fuse<line[2].fuse && line[2].fuse<line[0].fuse);
  bomb(g);
  assert.equal(g.spent,1);
  g.enemies.push(extra);
  advance(g,g.chain+dt);
  assert.equal(g.life,life);
  assert.equal(g.kills,line.length);
  assert.equal(g.events.filter(e=>e.kind==="blast").length,line.length);
  assert.deepEqual(g.enemies,[extra]);
  bomb(g);
  advance(g,g.chain+dt);
  assert.equal(g.bombs,0);
  assert.equal(g.kills,line.length+1);
  g.bombs = 1;
  bomb(g); // Empty road.
  assert.equal(g.bombs,1);
  g.bombs = 0;
  g.enemies = [{...extra,hp:extra.max,fuse:undefined}];
  bomb(g); // Empty inventory.
  assert.equal(g.spent,2);
  assert.equal(g.enemies[0].fuse,undefined);
}

// Last-frame leaks count before victory. Finished runs must not mutate.
for (const losing of [true,false]) {
  const g = fresh(random(1));
  tap(g,towers(g)[0]);
  g.life = losing ? 1 : 2;
  g.time = duration-dt;
  g.nextSpawn = g.nextDrop = Infinity;
  g.enemies = [enemyAt(g,22.499)];
  step(g,dt);
  assert.equal(g.life,losing ? 0 : 1);
  assert.equal(g.status,losing ? "lost" : "won");
  assert.equal(g.time,duration);
  const final = JSON.stringify(g);
  tap(g,unopened(g)[0]);
  bomb(g);
  step(g,dt);
  assert.equal(JSON.stringify(g),final);
}

// One tap per decision. A merge takes two decisions. The policies never inspect
// future spawns, the loot bag, or the generator state.
const coverage = i => {
  const p = center(i);
  let count = 0;
  for (let d=0; d<22.5; d+=.25) {
    const q = road(d);
    if (Math.hypot(p.x-q.x,p.y-q.y) <= range(1)) count++;
  }
  return count;
};
const rank = Object.fromEntries(tileIds.map(i => [i,coverage(i)]));
function act(g, policy, pick) {
  if (policy.idle) return;
  const choose = list => list[Math.floor(pick()*list.length)];
  const choosePlace = list => policy.aim
    ? list.sort((a,b)=>rank[b]-rank[a])[0] : choose(list);
  if (policy.bombs && g.bombs && g.chain<=0 && g.enemies.some(e=>e.d>20)) {
    bomb(g);
    return;
  }
  const ready = available(g);
  if (policy.merge) {
    for (let level=3; level>=1; level--) {
      const pairs = ready.filter(i=>g.tiles[i].level===level);
      if (pairs.length<2) continue;
      if (pairs.includes(g.selected)) {
        tap(g,choosePlace(pairs.filter(i=>i!==g.selected)));
      } else {
        tap(g,policy.aim ? pairs.sort((a,b)=>rank[a]-rank[b])[0] : choose(pairs));
      }
      return;
    }
  }
  const free = slots(g,"free");
  if (free.length && g.gold>=price) {
    tap(g,choosePlace(free));
    return;
  }
  const crates = unopened(g);
  if (policy.open && crates.length && ready.length && workers(g).length<policy.open) {
    tap(g,choose(crates));
  }
}
const policies = {
  idle:     {every:1, idle:true},
  build:    {every:1},
  noMerge:  {every:1, open:1, bombs:true},
  basicOnly:{every:1, open:1},
  slowNoBomb:{every:3, open:1, merge:true},
  slow:     {every:3, open:1, merge:true, bombs:true},
  casual:   {every:1.5, open:1, merge:true, bombs:true},
  aimed:    {every:1.5, open:1, merge:true, bombs:true, aim:true},
  fast:     {every:.55, open:2, merge:true, bombs:true, aim:true},
  fastNoBomb:{every:.55, open:2, merge:true, aim:true}
};
const games = 24;
const results = [];
for (const [name, policy] of Object.entries(policies)) {
  const totals = {wins:0, time:0, life:0, kills:0, opened:0, merged:0, spent:0};
  for (let i=0; i<games; i++) {
    const g = fresh(random(9013+i*104729)), pick = random(17+i*7919);
    let leaks = 0;
    const life = g.life;
    if (policy.idle) tap(g,towers(g)[0]);
    for (let f=0; f<=duration*hz; f++) {
      if (f%Math.round(policy.every*hz)===0) act(g,policy,pick);
      step(g,dt);
      leaks += g.events.reduce((n,e)=>n+(e.kind==="leak"),0);
      g.events.length = 0;
      if (f%hz===0) {
        assert.ok(Number.isFinite(g.gold) && g.gold>=0 && g.bombs>=0);
        assert.equal(g.spawned,g.kills+leaks+g.enemies.length);
        const targets = workers(g).map(i=>g.tiles[i].target);
        assert.equal(new Set(targets).size,targets.length);
        assert.ok(targets.every(t=>g.tiles[t].kind==="crate" && g.tiles[t].left>0));
        assert.ok(towers(g).every(i=>g.tiles[i].level>=1 && g.tiles[i].level<=4));
      }
      if (g.status==="won" || g.status==="lost") break;
    }
    assert.equal(g.life,Math.max(0,life-leaks));
    assert.equal(g.spawned,g.kills+leaks+g.enemies.length);
    assert.equal(g.status,g.life ? "won" : "lost");
    if (g.status==="won") {
      assert.equal(g.time,duration);
      totals.wins++;
    }
    for (const key of ["time","life","kills","opened","merged","spent"]) totals[key]+=g[key];
  }
  const {wins,...metrics} = totals;
  results.push({policy:name,wins:wins+"/"+games,
    ...Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,Math.round(v/games*10)/10]))});
}
console.table(results);
console.log("Break Guard passed.",games*results.length,"full games. Win rates are diagnostic, not balance thresholds.");
