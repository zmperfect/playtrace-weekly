"use strict";

const assert = require("node:assert/strict");
const game = require("../dist/dice-town.js");
const { fresh, play, advance, worth, rent, preview, ranks, LIMIT } = game;

const own = (s, i, owner, level=1) => Object.assign(s.lots[i], {owner, level});
const lastHop = h => h.next + (h.count - 1) * h.pace;

// Stop as the player lands, before any robot can change the board.
function land(s, n=1, mode="single") {
  const events = [];
  assert.ok(play(s, mode, n, () => (n - .5) / 6));
  advance(s, lastHop(s.move[0]) - s.time, e => events.push(e));
  assert.equal(events.filter(e => e.kind === "land" && e.id === 0).length, 1);
  return events;
}

// An ordinary six and a double grant buyout power without spending an aim.
for (const [mode,face] of [["single",6],["pair",3]]) {
  const s = fresh(), p = s.people[0], aim = p.aim;
  own(s,6,1);
  land(s,face,mode);
  assert.equal(p.pos,6);
  assert.equal(s.lots[6].owner,p.id);
  assert.equal(p.aim,aim);
}

{
  const s = fresh();
  own(s,11,0);
  s.people[1].aim = s.people[1].pair = 0;
  assert.ok(play(s,"single",null,()=>.99));
  advance(s,Math.max(...s.move.map(lastHop)));
  assert.equal(s.lots[11].owner,1,"Bots should also buy out on an ordinary six");
  assert.ok(s.gain>0);
}

{
  const s = fresh(), p = s.people[0];
  const cash = p.cash, total = worth(s,p), price = s.lots[1].price;
  assert.equal(rent(s,1), 0);
  land(s);
  assert.equal(s.lots[1].owner, p.id);
  assert.equal(s.lots[1].level, 1);
  assert.equal(p.cash, cash - price);
  assert.equal(worth(s,p), total);
  const poor = fresh();
  poor.people[0].cash = price-1;
  land(poor);
  assert.equal(poor.lots[1].owner, -1);
  assert.equal(poor.people[0].cash, price-1);
}

{
  const s = fresh(), p = s.people[0];
  own(s,1,p.id);
  own(s,3,p.id);
  const total = worth(s,p), before = rent(s,1);
  assert.equal(preview(s,p,2).link, 2);
  land(s,2,"aim");
  assert.equal(game.adjacent(s,2,p.id), 2);
  assert.ok(rent(s,1) > before && worth(s,p) > total);
  assert.equal(s.paid, 0);
  const upgrade = fresh();
  own(upgrade,1,0);
  const initial = rent(upgrade,1);
  land(upgrade);
  assert.equal(upgrade.lots[1].level, 2);
  assert.ok(rent(upgrade,1) > initial);
}

// The increased late-game fee applies on arrival even when the roll is earlier.
{
  const s = fresh(), p = s.people[0];
  own(s,1,1);
  const early = rent(s,1);
  let low = 0, high = LIMIT-1;
  while (low+1 < high) {
    const t = Math.floor((low+high)/2);
    if (rent(s,1,t) > early) high = t;
    else low = t;
  }
  s.time = low;
  p.cash = s.lots[1].price + early;
  assert.equal(preview(s,p,1).word,"钱不足");
  land(s,1,"aim");
  assert.ok(s.paid > early);
  assert.equal(s.lots[1].owner,1);
}

// Acquisition pays the posted toll first, then transfers the upgraded building.
for (const enough of [true,false]) {
  const s = fresh(), [p,seller] = s.people;
  own(s,1,seller.id,2);
  const price = worth(s,seller)-seller.cash, fee = rent(s,1), cash = seller.cash;
  p.cash = price + fee - Number(!enough);
  const q = preview(s,p,1);
  assert.equal(q.cost, price);
  assert.equal(q.word, enough ? "收购" : "钱不足");
  land(s,1,"aim");
  assert.equal(s.paid, fee);
  assert.equal(s.lots[1].owner, enough ? p.id : seller.id);
  assert.equal(s.lots[1].level, 2);
  assert.equal(seller.cash, cash + fee + (enough ? price : 0));
  assert.equal(p.cash, enough ? 0 : price-1);
}

{
  const s = fresh(), [p,owner] = s.people;
  for (const i of [1,2,3]) own(s,i,owner.id);
  const cash = p.cash, balance = owner.cash;
  const costs = [1,2,3].map(i => rent(s,i));
  const bills = land(s,3).filter(e => e.kind === "rent");
  assert.deepEqual(bills.map(e => e.i), [1,2,3]);
  assert.deepEqual(bills.map(e => e.base), costs);
  assert.deepEqual(bills.map(e => e.combo), [1,2,3]);
  const charged = costs.reduce((a,b) => a+b,0);
  assert.equal(s.paid, charged);
  assert.equal(p.cash, cash-charged);
  assert.equal(owner.cash, balance + owner.income);
  assert.ok(owner.income > charged, "Combo premium should not be charged to the passer");
  assert.equal(s.lots[3].owner, owner.id);
  const poor = fresh();
  for (const i of [1,2,3]) own(poor,i,owner.id);
  poor.people[0].cash = costs[0]+1;
  land(poor,3);
  assert.equal(poor.paid, costs[0]+1);
  assert.equal(poor.people[0].cash, 0);
  s.time = LIMIT-1;
  assert.ok(rent(s,1) > costs[0]);
}

// Crossing the port and stopping on it both pay once. Preview includes that pay.
{
  const s = fresh(), p = s.people[0], cash = p.cash, pair = p.pair, aim = p.aim;
  p.pos = s.lots.length - 1;
  const events = land(s);
  assert.equal(events.filter(e => e.kind === "lap").length, 1);
  const salary = p.cash-cash;
  assert.ok(salary > 0 && p.pair > pair && p.aim > aim);
  const cross = fresh(), q = cross.people[0];
  q.pos = cross.lots.length - 1;
  q.cash = cross.lots[1].price-1;
  assert.equal(preview(cross,q,2).word, "买地");
  land(cross,2);
  assert.equal(cross.lots[1].owner, q.id);
  assert.equal(q.cash, salary-1);
  for (const [i,key] of [[5,"pair"],[10,"cash"],[15,"aim"]]) {
    const board = fresh(), player = board.people[0], initial = player[key];
    player.pos = i-1;
    land(board);
    assert.ok(player[key] > initial);
  }
}

{
  const s = fresh(), p = s.people[0];
  assert.equal(LIMIT, 120000);
  advance(s,LIMIT);
  assert.deepEqual(s,fresh());
  for (const n of [0,7,2.5,NaN]) assert.equal(play(s,"aim",n), false);
  assert.deepEqual(s,fresh());
  for (const mode of ["pair","aim"]) {
    p[mode] = 0;
    assert.equal(play(s,mode,1), false);
    p[mode] = 1;
  }
  s.paused = true;
  assert.equal(play(s,"pair"),false);
  assert.equal(p.pair,1);
  s.paused = false;
  assert.ok(play(s,"pair",null,()=>.99));
  assert.deepEqual(s.dice,[6,6]);
  assert.equal(p.pair,0);
  assert.equal(play(s,"aim",2),false);
  assert.equal(p.aim,1);
  advance(s,s.move[0].next);
  s.paused = true;
  const paused = structuredClone(s);
  advance(s,LIMIT);
  assert.equal(play(s,"single"),false);
  assert.deepEqual(s,paused);
  s.paused = false;
  advance(s,Math.max(...s.move.map(lastHop))-s.time);
  assert.equal(p.pos,12);
  assert.equal(s.move,null);
  const aim = p.aim;
  assert.ok(play(s,"aim",1,()=>.5));
  assert.equal(p.aim,aim-1);
  advance(s,LIMIT-1-s.time);
  assert.equal(s.end,false);
  assert.ok(play(s,"single",null,()=>.5));
  const final = structuredClone(s.people), events = [];
  advance(s,LIMIT,e=>events.push(e.kind));
  advance(s,LIMIT,e=>events.push(e.kind));
  assert.deepEqual(events,["end"]);
  assert.equal(s.time,LIMIT);
  assert.equal(s.move,null);
  assert.equal(s.end,true);
  assert.equal(play(s,"single"),false);
  assert.deepEqual(s.people,final);
}

// A player with less cash but more property must finish above a cash-only player.
{
  const s = fresh();
  own(s,2,3);
  s.people[3].cash = s.people[0].cash-1;
  assert.equal(ranks(s)[0].id,3);
  assert.deepEqual(s.people.map(p=>p.id),[0,1,2,3]);
}

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
}
const strategies = {
  single: () => ["single"],
  pair: (s,p) => [p.pair ? "pair" : "single"],
  connect(s,p) {
    if (p.aim) {
      const moves = [1,2,3,4,5,6].map(n => {
        const { i, link, word } = preview(s,p,n), lot = s.lots[i];
        if (!lot.price || lot.owner === p.id || word === "钱不足") return { n, score:0 };
        return { n, score:1 + 3*link + Number(lot.owner>=0) + n/10 };
      });
      const best = moves.sort((a,b) => b.score-a.score)[0];
      if (best.score) return ["aim",best.n];
    }
    return [p.pair ? "pair" : "single"];
  }
};

// Every policy uses the same seed sequence and allows 350ms to choose a move.
// Win rates are reported for tuning.
const games = Number(process.argv[2] ?? 60);
assert.ok(Number.isSafeInteger(games) && games > 0, "Expected a positive number of games per strategy");

function advanceRound(s, split) {
  const dt = Math.max(...s.move.map(lastHop))-s.time + 350;
  const frames = split && structuredClone(s), events = [];
  advance(s,dt,e => events.push({...e,time:s.time}));
  if (split) {
    const replay = [];
    for (let left=dt; left>0; left-=16) {
      advance(frames,Math.min(16,left),e => replay.push({...e,time:frames.time}));
    }
    assert.deepEqual(frames,s);
    assert.deepEqual(replay,events);
  }
  if (!s.end) {
    const arrivals = events.filter(e => e.kind === "land").map(e => e.id);
    assert.deepEqual(arrivals.sort((a,b)=>a-b),s.people.map(p=>p.id),"Each player and bot must land once");
  }
  assert.equal(s.move,null);
  for (const p of s.people) {
    assert.ok(p.cash >= 0 && p.aim >= 0 && p.pair >= 0 && s.lots[p.pos]);
  }
  assert.equal(s.gain,events.reduce((sum,e) => sum + (e.kind==="rent" && e.owner===0 ? e.income : 0),0));
  assert.equal(s.paid,events.reduce((sum,e) => sum + (e.kind==="rent" && e.id===0 ? e.base : 0),0));
}

for (const [label,strategy] of Object.entries(strategies)) {
  const places = [0,0,0,0], totals = [0,0,0,0], lots = [0,0,0,0];
  let turns = 0;
  for (let i=0; i<games; i++) {
    const s = fresh(), rng = random(i*12345+777);
    while (!s.end) {
      const [mode,n] = strategy(s,s.people[0]);
      assert.ok(play(s,mode,n,rng));
      advanceRound(s,i<3);
      turns++;
    }
    assert.equal(s.time,LIMIT);
    const results = ranks(s);
    assert.equal(new Set(results.map(p=>p.id)).size,s.people.length);
    places[results.findIndex(p=>p.id===0)]++;
    results.forEach((p,index) => {
      assert.equal(p.total,worth(s,s.people[p.id]));
      if (index) assert.ok(results[index-1].total >= p.total);
      totals[p.id] += p.total;
      lots[p.id] += s.lots.filter(lot => lot.owner === p.id).length;
    });
  }
  const average = nums => nums.map(n => +(n/games).toFixed(2));
  console.log(label, {places, meanWorth:average(totals), meanLots:average(lots), meanTurns:+(turns/games).toFixed(1)});
}
console.log("Dice Town passed.",games*Object.keys(strategies).length,"full games.");
